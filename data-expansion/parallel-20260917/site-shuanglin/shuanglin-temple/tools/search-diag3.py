# -*- coding: utf-8 -*-
# 检索通道诊断 v3：sogou / 360 / wikipedia / baike
import urllib.request, urllib.parse, re, io, os

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9'}
here = os.path.dirname(os.path.abspath(__file__))
out = io.open(os.path.join(here, 'search-diag3.txt'), 'w', encoding='utf-8')

def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()

q = urllib.parse.quote('双林寺 菩萨殿 千手观音')

# sogou
try:
    t = fetch('https://www.sogou.com/web?query=' + q).decode('utf-8', 'replace')
    out.write('SOGOU len=%d title=%s\n' % (len(t), re.search(r'<title>(.*?)</title>', t, re.S).group(1)[:60] if re.search(r'<title>(.*?)</title>', t, re.S) else '?'))
    for m in re.findall(r'<h3[^>]*>.*?<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', t, re.S)[:10]:
        out.write('  %s | %s\n' % (re.sub(r'<[^>]+>', '', m[1]).strip()[:70], m[0][:130]))
except Exception as e:
    out.write('SOGOU ERROR %s\n' % e)

# 360 so.com
try:
    t = fetch('https://www.so.com/s?q=' + q).decode('utf-8', 'replace')
    out.write('SO360 len=%d title=%s\n' % (len(t), re.search(r'<title>(.*?)</title>', t, re.S).group(1)[:60] if re.search(r'<title>(.*?)</title>', t, re.S) else '?'))
    for m in re.findall(r'<h3[^>]*>.*?<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', t, re.S)[:10]:
        out.write('  %s | %s\n' % (re.sub(r'<[^>]+>', '', m[1]).strip()[:70], m[0][:130]))
except Exception as e:
    out.write('SO360 ERROR %s\n' % e)

# zh.wikipedia 双林寺
try:
    t = fetch('https://zh.wikipedia.org/wiki/' + urllib.parse.quote('双林寺 (平遥县)')).decode('utf-8', 'replace')
    out.write('WIKI len=%d title=%s\n' % (len(t), re.search(r'<title>(.*?)</title>', t, re.S).group(1)[:80] if re.search(r'<title>(.*?)</title>', t, re.S) else '?'))
except Exception as e:
    out.write('WIKI ERROR %s\n' % e)

# baidu baike
try:
    t = fetch('https://baike.baidu.com/item/' + urllib.parse.quote('双林寺')).decode('utf-8', 'replace')
    out.write('BAIKE len=%d title=%s\n' % (len(t), re.search(r'<title>(.*?)</title>', t, re.S).group(1)[:80] if re.search(r'<title>(.*?)</title>', t, re.S) else '?'))
except Exception as e:
    out.write('BAIKE ERROR %s\n' % e)

out.close()
print('done')
