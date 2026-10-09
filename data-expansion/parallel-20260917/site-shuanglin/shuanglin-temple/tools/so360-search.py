# -*- coding: utf-8 -*-
# 360搜索批量检索（结果仅用于发现URL，不作依据）
import urllib.request, urllib.parse, re, io, os, time

QUERIES = [
    "双林寺 菩萨殿 千手观音",
    "双林寺 娘娘殿 贞义祠",
    "双林寺 千佛殿 渡海观音 悬塑",
    "双林寺 大雄宝殿 景泰 柱础",
    "双林寺 释迦殿 阎锡山 伙房",
    "双林寺 唐槐 宋碑 明钟",
    "双林寺 天王殿 天冠弥勒",
    "双林寺 彩塑 研究 文物局",
    "双林寺 罗汉殿 哑罗汉 醉罗汉",
    "双林寺 韦驮 全国第一",
]

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9'}
here = os.path.dirname(os.path.abspath(__file__))
out = io.open(os.path.join(here, 'so360-results.txt'), 'w', encoding='utf-8')

for q in QUERIES:
    url = 'https://www.so.com/s?q=' + urllib.parse.quote(q)
    try:
        t = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode('utf-8', 'replace')
        items = re.findall(r'<h3[^>]*>.*?<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', t, re.S)
        out.write('=== %s (%d)\n' % (q, len(items)))
        for u, ti in items[:12]:
            ti = re.sub(r'<[^>]+>', '', ti).strip()
            out.write('%s | %s\n' % (ti[:90], u[:200]))
    except Exception as e:
        out.write('=== %s ERROR %s\n' % (q, e))
    out.write('\n')
    time.sleep(2)
out.close()
print('done')
