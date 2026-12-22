import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from lane_inputs import fingerprint, idle_checkpoint, load_state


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


if __name__ == '__main__':
    unittest.main()
