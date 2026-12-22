import json
import os
import runpy
from contextlib import ExitStack
import shutil
import sys
from unittest.mock import patch, Mock
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from lane_inputs import (changed_inputs, compact_prompt, fingerprint, idle_checkpoint,
                         input_snapshot, load_state, output_hashes, record_progress)


class LaneInputTests(unittest.TestCase):
    def test_corrupt_state_preserves_original_and_waits(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / 'parallel-writing-retry-state.json'
            path.write_bytes(bytes(153))
            self.assertEqual(load_state(path)['status'], 'waiting_inputs')
            self.assertEqual(path.with_suffix('.corrupt.json').read_bytes(), bytes(153))
            path.write_bytes(b'{"status":')
            with self.assertRaises(json.JSONDecodeError):
                load_state(path)

    def test_only_relevant_changes_wake_owner(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp) / 'codex-k3-runner'
            root.mkdir()
            def current():
                return fingerprint(root, 'site-pingyao')
            base = current()
            other = root.parent / 'data-expansion/longrun-20260915/jinci/parent-review-v01.md'
            other.parent.mkdir(parents=True)
            other.write_text('one')
            self.assertEqual(current(), base)
            review = other.parents[1] / 'pingyao' / other.name
            review.parent.mkdir()
            review.write_text('one')
            changed = current()
            self.assertNotEqual(changed, base)
            review.touch()
            self.assertEqual(current(), changed)
            review.write_text('two')
            self.assertNotEqual(current(), changed)

    def test_pending_inputs_do_not_suspend_unfinished_work(self):
        self.assertFalse(idle_checkpoint({'waiting_inputs': ['source'], 'in_progress': 'draft'}))
        self.assertFalse(idle_checkpoint({'waiting_inputs': ['source']}))
        self.assertTrue(idle_checkpoint({'waiting_inputs': ['source']}, unchanged=True))
        self.assertFalse(idle_checkpoint({'in_progress': 'draft', 'waiting_inputs': ['source']}, unchanged=True))
        self.assertTrue(idle_checkpoint({'status': 'waiting_inputs'}))
        self.assertTrue(idle_checkpoint({'completed_units': [{'unit': 'feedback-watch-1'}]}))



class DispatchTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / 'codex-k3-runner'
        self.work = self.root.parent / 'data-expansion/parallel-20260917'
        self.owner = self.work / 'site-jinci/jinci'
        self.eval = self.work / 'text-eval/jinci'
        for folder in (self.root, self.owner, self.eval):
            folder.mkdir(parents=True)

    def snapshot(self, lane):
        return input_snapshot(self.root, lane)

    def test_ack_cycle_stops_both_ways(self):
        before = self.snapshot('site-jinci')
        (self.owner / 'research-eval-ack-v63-20261222-v01.md').write_text('ack')
        (self.eval / 'jinci-evaluation-20261222-v18.md').write_text(
            '# 评估 research-eval-ack-v52 读收对账', encoding='utf8')
        (self.root / 'controller-control.json').write_text('{"mode":"run"}')
        self.assertEqual(self.snapshot('site-jinci'), before)
        self.assertEqual(self.snapshot('text-eval'), {})
        for lane in ('site-jinci', 'text-eval'):
            self.assertFalse(output_hashes(self.work, lane))

    def test_feedback_is_scoped_and_actionable(self):
        review = self.eval / 'jinci-evaluation-v20.md'
        review.write_text('NO_ACTION\npass')
        self.assertFalse(self.snapshot('site-jinci'))
        self.assertTrue(output_hashes(self.work, 'text-eval'))
        review.write_text('ACTION_REQUIRED: JC-7 amend citation\nresearch-eval-ack-v63')
        self.assertTrue(self.snapshot('site-jinci'))
        self.assertFalse(self.snapshot('writing'))

    def test_independent_queues_skip_copies_and_scratch(self):
        (self.owner / 'guide.md').write_text('chapter')
        (self.owner / 'city-map.png').write_bytes(b'map')
        for directory in ['research-assets', '.edge-profile', '_tmp']:
            d = self.owner / directory
            d.mkdir()
            (d / 'photo.png').write_bytes(b'raw')
            (d / 'data.json').write_text('{}')
        text = self.snapshot('text-eval')
        visual = self.snapshot('visual-eval')
        self.assertEqual(len(text), 1)
        self.assertEqual(len(visual), 1)
        copy = self.owner / 'guide-v2.md'
        copy.write_text('chapter')
        self.assertFalse(changed_inputs(text, self.snapshot('text-eval')))
        copy.write_text('new chapter')
        self.assertEqual(len(changed_inputs(text, self.snapshot('text-eval'))), 1)
        self.assertEqual(visual, self.snapshot('visual-eval'))

    def test_production_changes_wake_relevant_review(self):
        route = self.root.parent / 'miniprogram-data/jinci.json'
        route.parent.mkdir()
        route.write_text('{"layout":{"width":1},"intro":"abc"}')
        text, visual = self.snapshot('text-eval'), self.snapshot('visual-eval')
        route.write_text('{"layout":{"width":2},"intro":"abc"}')
        self.assertEqual(text, self.snapshot('text-eval'))
        self.assertNotEqual(visual, self.snapshot('visual-eval'))
        self.assertTrue(self.snapshot('site-jinci'))
        self.assertFalse(self.snapshot('site-wall'))

    def test_only_checkpoint_changes_stop_after_two_turns(self):
        state = {'status': 'completed'}
        for i in range(2):
            record_progress(state, {'round':i}, changed=True, produced=False, handover=False)
            self.assertEqual(state['status'], 'completed' if i==0 else 'waiting_inputs')
        for produced, handover in [(True,False), (False,True)]:
            state = {'status':'completed','idle_rounds':1}
            record_progress(state, {}, changed=True, produced=produced, handover=handover)
            self.assertEqual(state['status'], 'completed')
            self.assertEqual(state['idle_rounds'], 0)

    @unittest.skipUnless(sys.platform == 'win32', 'runner uses Windows phase locks')
    def test_live_runner_skips_ack_then_wakes_and_backs_off(self):
        script = self.root / 'run-k3.py'
        shutil.copyfile(Path(__file__).with_name(script.name), script)
        phase = 'parallel-site-jinci'
        (self.root / (phase + '-prompt.txt')).write_text('task')
        state = self.root / (phase + '-retry-state.json')
        (self.eval / 'review.md').write_text('ACTION_REQUIRED: JC-7 evidence')
        review = self.eval / 'receipt.md'
        review.write_text('ack')
        child = Mock(pid=7, stdout=[])
        child.wait.return_value = 0
        def dispatch():
            # Each real invocation exits and releases its Windows phase lock.
            original = Path.open
            with ExitStack() as stack:
                def open_file(path, *args, **kwargs):
                    handle = original(path, *args, **kwargs)
                    if path.suffix == '.lock':
                        stack.callback(handle.close)
                    return handle
                with patch.object(Path, 'open', open_file), self.assertRaises(SystemExit) as result:
                    runpy.run_path(str(script), run_name='__main__')
            return result.exception.code
        with patch.object(sys, 'argv', [str(script), phase]), patch.dict(
                os.environ, {'KIMI_MODEL_API_KEY': 'test-only'}), patch(
                'subprocess.Popen', return_value=child) as spawn:
            self.assertEqual(dispatch(), 0)
            self.assertEqual(dispatch(), 0)
            self.assertEqual(json.loads(state.read_bytes())['status'], 'waiting_inputs')
            review.write_text('ack again')
            self.assertEqual(dispatch(), 0)
            self.assertEqual(spawn.call_count, 2)
            (self.eval / 'review.md').write_text('ACTION_REQUIRED: JC-8 fix name')
            child.wait.return_value = 1
            self.assertEqual(dispatch(), 1)
            self.assertIn('jinci/review.md', spawn.call_args.args[0][-1])
            self.assertEqual(dispatch(), 1)
            self.assertEqual(json.loads(state.read_bytes())['status'], 'cooldown')
            self.assertIn('Cooldown', dispatch())
            self.assertEqual(spawn.call_count, 4)

    def test_packet_keeps_permissions_and_rule_links(self):
        prompt = '不得发布\n全路线队列：all-sites\nRULE guide.md\nlarge body'
        result = compact_prompt(prompt, ['jinci/guide.md'])
        for needed in ('不得发布', 'RULE guide.md', 'jinci/guide.md'):
            self.assertIn(needed, result)
        self.assertNotIn('large body', result)


if __name__ == '__main__':
    unittest.main()
