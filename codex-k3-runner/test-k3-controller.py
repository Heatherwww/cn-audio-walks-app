import importlib.util
import pathlib
import unittest

spec=importlib.util.spec_from_file_location('controller',pathlib.Path(__file__).with_name('k3-controller.py'))
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)

class DispatchTests(unittest.TestCase):
    def call(self,state=None,busy=False,old=False,result=None,mode='run',ack=False):
        return c.decide({'mode':mode,'ack_error':ack},state or {},busy,old,result or {},1000)
    def test_no_duplicate_active_or_legacy(self):
        self.assertEqual(self.call(busy=True),'running')
        self.assertEqual(self.call(old=True),'legacy_supervisor')
    def test_cooldown_is_respected_even_after_manual_resume(self):
        self.assertEqual(self.call({'status':'cooldown','next_attempt_at':1001},ack=True),'cooldown')
        self.assertEqual(self.call({'status':'cooldown','next_attempt_at':999}),'launch')
    def test_errors_require_explicit_resume(self):
        self.assertEqual(self.call({'status':'needs_review'}),'needs_review')
        self.assertEqual(self.call({'status':'needs_review'},ack=True),'launch')
    def test_pause_does_not_kill_current_round(self):
        self.assertEqual(self.call(mode='pause',busy=True),'running')
        self.assertEqual(self.call(mode='pause'),'paused')
    def test_finished_or_blocked_never_loops(self):
        for s in ['completed','all_work_exhausted']:
            self.assertEqual(self.call(result={'status':s}),'review_required')
    def test_site_review_does_not_stop_queue(self):
        for status in ['blocked','ready_for_parent_review','awaiting_parent_review']:
            self.assertEqual(self.call(result={'status':status}),'launch')
        self.assertEqual(self.call(result={'status':'blocked','global_blocker':True}),'review_required')
    def test_unfinished_and_stale_state_can_resume(self):
        self.assertEqual(self.call({'status':'completed'},result={'status':'in_progress'}),'launch')
        self.assertEqual(self.call({'status':'running'}),'launch')
    def test_os_file_lock_prevents_duplicate(self):
        p=pathlib.Path(__file__).with_name('controller-test.lock')
        f=c.acquire(p)
        try:self.assertTrue(c.held(p))
        finally:f.close()
        self.assertFalse(c.held(p));p.unlink()

if __name__=='__main__':unittest.main()
