# -*- coding: utf-8 -*-
# 诊断：Bing 结果页真实标记
import urllib.request, urllib.parse, re, io, os

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9'}
q = '双林寺 千手观音 菩萨殿'
url = 'https://www.bing.com/search?q=' + urllib.parse.quote(q) + '&mkt=zh-CN&setlang=zh-hans&count=15'
raw = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()
t = raw.decode('utf-8', 'replace')
out = io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bing-diag.txt'), 'w', encoding='utf-8')
out.write('len=%d\n' % len(t))
i = t.find('<h2')
out.write('first h2 context:\n' + t[max(0, i-400):i+400] + '\n')
out.write('b_algo count=%d\n' % t.count('b_algo'))
out.write('title=' + (re.search(r'<title>(.*?)</title>', t, re.S).group(1) if re.search(r'<title>(.*?)</title>', t, re.S) else 'NONE') + '\n')
out.close()
print('written')
