import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from blind_review import compare
from model_policy import EFFORT, FLASH, PRO, RESERVE, migrate_session, sampled, select


class RoutingTests(unittest.TestCase):
    def test_task_routes(self):
        for phase in ['parallel-writing', 'parallel-site-wall', 'parallel-research', 'collab-draft-v01']:
            self.assertEqual(select(phase), FLASH)
        for phase in ['parallel-text-eval', 'parallel-visual-eval', 'collab-route-map-v01', 'collab-research-safety']:
            self.assertEqual(select(phase), PRO)
        self.assertEqual(select('parallel-site-wall', 'map'), PRO)
        self.assertEqual(select('collab-map', explicit=RESERVE), RESERVE)
        self.assertEqual(EFFORT, 'high')

    def test_stable_weight_and_sample(self):
        keys = ['collab-unit-' + str(i) for i in range(10000)]
        self.assertTrue(6800 <= sum(select(k)==FLASH for k in keys) <= 7200)
        self.assertTrue(900 <= sum(map(sampled,keys)) <= 1100)
        self.assertFalse(any(select(k)==RESERVE for k in keys))

    def test_model_switch_drops_session_not_checkpoint(self):
        state = dict(model=RESERVE, session_id='old', status='waiting_inputs', input_hash='saved')
        with self.assertRaises(SystemExit):
            migrate_session(state, PRO, 'old')
        migrate_session(state, FLASH, None)
        self.assertEqual(state, dict(model=RESERVE, status='waiting_inputs', input_hash='saved'))
        state.update(model=FLASH, session_id='new')
        migrate_session(state, FLASH, 'new')
        self.assertEqual(state['session_id'], 'new')

    def test_blind_runs_have_separate_feedback(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp) / 'codex-k3-runner'
            docs = root / 'collaboration'
            docs.mkdir(parents=True)
            phase = 'collab-test'
            (root / (phase+'-prompt.txt')).write_text('test')
            original = docs / 'KIMI-FEEDBACK.md'
            original.write_text('base')
            def fake(cmd, **kwargs):
                workspace = Path(cmd[-1])
                feedback = workspace / root.name / 'collaboration' / original.name
                self.assertEqual(feedback.read_text(), 'base')
                feedback.write_text('base\nanswer')
                return subprocess.CompletedProcess(cmd, 0)
            with patch('blind_review.subprocess.run', side_effect=fake):
                self.assertEqual(compare(root,phase), 0)
            self.assertEqual(original.read_text(), 'base')
            out = root.parent / 'temp/qa/blind' / phase
            self.assertEqual({v['model'] for v in json.loads((out/'key.json').read_text()).values()}, {PRO,FLASH})
            for key in 'AB':
                self.assertEqual((out/(key+'.md')).read_text().strip(),'answer')


if __name__ == '__main__':
    unittest.main()
