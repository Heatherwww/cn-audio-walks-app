import importlib.util,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch,Mock
spec=importlib.util.spec_from_file_location('pk',Path('codex-k3-runner/parallel-k3.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class StopLoop(BaseException): pass
class Tests(unittest.TestCase):
 def test_locked_replace_retries(self):
  with tempfile.TemporaryDirectory() as td:
   target=Path(td)/'state.json';replace=m.os.replace;calls=[]
   def flaky(src,dst):
    calls.append(src)
    if len(calls)<3:raise PermissionError('reader holds file')
    replace(src,dst)
   with patch.object(m.os,'replace',side_effect=flaky),patch.object(m.time,'sleep'):
    m.write(target,{'ok':True})
   self.assertEqual(m.read(target),{'ok':True});self.assertEqual(len(calls),3)
   self.assertEqual(list(Path(td).glob('*.tmp')),[])
 def test_status_write_failure_does_not_stop_dispatch(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);control=root/'control.json';control.write_text('{"mode":"run"}')
   api=Mock();api.CONTROL=control;api.RUNTIME=root/'runtime.json';api.held.return_value=False;api.alive.return_value=False
   child=Mock();child.poll.return_value=None;child.pid=123
   with patch.object(m,'ROOT',root),patch.object(m,'packet'),patch.object(m,'write',side_effect=PermissionError('locked')),patch.object(m.subprocess,'Popen',return_value=child) as spawn,patch.object(m.time,'sleep',side_effect=[None,StopLoop()]):
    with self.assertRaises(StopLoop):m.supervise(api)
    self.assertEqual(spawn.call_count,len(m.ROLES))
 def test_five_workers_no_duplicate_second_tick(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);control=root/'control.json';control.write_text('{"mode":"run"}')
   api=Mock();api.CONTROL=control;api.RUNTIME=root/'runtime.json';api.held.return_value=False;api.alive.return_value=False
   child=Mock();child.poll.return_value=None;child.pid=123
   with patch.object(m,'ROOT',root),patch.object(m,'packet') as packet,patch.object(m.subprocess,'Popen',return_value=child) as spawn,patch.object(m.time,'sleep',side_effect=[None,StopLoop()]):
    with self.assertRaises(StopLoop):m.supervise(api)
    self.assertEqual(spawn.call_count,len(m.ROLES));self.assertEqual(packet.call_count,len(m.ROLES))
 def test_user_pause_starts_none(self):
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);control=root/'control.json';control.write_text('{"mode":"pause"}')
   api=Mock();api.CONTROL=control;api.RUNTIME=root/'runtime.json';api.held.return_value=False;api.alive.return_value=False
   with patch.object(m,'ROOT',root),patch.object(m.subprocess,'Popen') as spawn,patch.object(m.time,'sleep',side_effect=StopLoop):
    with self.assertRaises(StopLoop):m.supervise(api)
    self.assertEqual(spawn.call_count,0)
unittest.main()
