# -*- coding: utf-8 -*-
# 临时检索辅助 v2：Bing HTML 结果解析（结果仅用于发现URL，不作依据）
import urllib.request, urllib.parse, re, io, os

QUERIES = [
    "双林寺 菩萨殿 千手观音",
    "双林寺 娘娘殿 贞义祠",
    "双林寺 千佛殿 渡海观音 悬塑",
    "双林寺 大雄宝殿 景泰 柱础",
    "双林寺 释迦殿 阎锡山 伙房",
    "双林寺 唐槐 宋碑 明钟",
    "双林寺 天王殿 天冠弥勒",
    "双林寺 彩塑 明代 研究 文物局",
]

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9'}

out = io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bing-results.txt'), 'w', encoding='utf-8')
for q in QUERIES:
    url = 'https://www.bing.com/search?q=' + urllib.parse.quote(q) + '&mkt=zh-CN&setlang=zh-hans&count=15'
    try:
        t = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode('utf-8', 'replace')
        items = re.findall(r'<h2[^>]*><a [^>]*href="([^"]+)"[^>]*>(.*?)</a></h2>(.*?)(?=<h2|$)', t, re.S)
        out.write('=== %s (%d)\n' % (q, len(items)))
        for u, ti, cap in items[:10]:
            ti = re.sub(r'<[^>]+>', '', ti).strip()
            cm = re.search(r'<p[^>]*>(.*?)</p>', cap, re.S)
            c = re.sub(r'<[^>]+>', '', cm.group(1)).strip()[:180] if cm else ''
            out.write(ti[:90] + '\n  ' + u[:170] + '\n')
            if c:
                out.write('  ' + c + '\n')
    except Exception as e:
        out.write('=== %s ERROR %s\n' % (q, e))
    out.write('\n')
out.close()
print('done')
