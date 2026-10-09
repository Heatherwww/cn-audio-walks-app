# -*- coding: utf-8 -*-
# 解析 so.com 跳转链接到真实 URL
import urllib.request, io, os

LINKS = {
    "360百科-平遥双林寺": "https://baike.so.com/doc/6503807-6717526.html",
    "知网空间-双林寺彩塑": "https://www.so.com/link?m=uKYa561FDjDj2lQEsGNSuuoDhIF4gxPevBg8s0g54QboO2AkJGayiSrtakEB%2FWiFb0tEwygsQsqwJW7Ol1bGlkocPeYHvh5%2BN2e7sMPCiq9MVnswyiv2qv5etFGZB2soceK%2BNqtegG5RBZSH5ggKGstE0jOquEPpz35cHJ%2",
    "book118-双林寺彩塑艺术研究": "https://max.book118.com/html/2015/0927/26249500.shtm",
    "新浪-自在观音千佛殿": "https://www.so.com/link?m=uN3m0OovWbYKJ6lHnc%2Fx%2FBcL15cWzVAMwxqjbZ4Q7ufGxaq49LzAYbjhIVIhtqJIDaLa3qurW673I6YpPeilRjvzNtravS1HJUknlDN18TnI3zhML9oyCUsmEuGccD%2FYcBbz1VSNuGekZknKLONcl7SEi22ecMMgX5DN5mZw",
    "东方彩塑艺术宝库:双林寺": "https://www.so.com/link?m=eAvrCWOKHXyoXoH6EJcIXXpA1tOn02srdUNlkJuJKG0uHFZgoTxWuMGiCloy2e%2Fln4BdzFPN9SDPndSnpri49rD5gUpUX8rfdDPnuKmPwKdll7bEs88NxP3DY%2FfRi0GtE6CkpsSyGvBgBV3%2FZtPQjsZkfOIGCWAszXeyzIab",
    "网易订阅-东方彩塑艺术宝库": "https://www.so.com/link?m=e6d2PDRMviwTQiYf47vW1hhbG6IgtBIchYh1sh2LjS7w%2Fj5qlFcLcgygT%2BR1p%2FBQHtTMoubAq%2BM8%2FshIMNdUQPNCCNFmSKnithZnHDZ6tLZa9bJUxBQSeLOzQvwG9oO90hsusVkwOOr8%2B6%2FmHRMksqSNj1N9xcwh",
    "腾讯新闻-平遥古城旁双林寺": "https://www.so.com/link?m=zPuCQpZYpFjoy8tpdGwqrFXdOW7hrjKb%2BM4vV5nDsKNLfC0QHIoqDrd8Bcp06IH8QHcHdAVe0Ew6EL44bNP6GMsCTKkclplTbEY9LLs4Pn7Bs1AKcC061O8Nrl%2BjPnSvX4jVOioz8qiGzHWeKygGxHkFs2DzDY1P%2B02e7GqR",
    "攻略-娘娘殿": "https://www.so.com/link?m=e8EmlI3qs0TnZI2QR1zp%2BJgPXhF1litlPIBiQTrvBpfEmPqoYKV0HfxRqtfRKIomkAUK6pSDSqa1HFTHtlla2RNeo2MzYwNByvSHKeCRT2P4qrOW7SeCsv5aywQDvvhhZUMySkRavLy0io6WbYicb2ATv3WcIrIGrbp6bu0Z17fq",
    "攻略-罗汉殿": "https://www.so.com/link?m=eZdbOZrHV53KN90at0AIzy9A%2FQ%2BqyrcGYupvX%2Bro8tb6qhhiHUxxVPSQI8H0%2BWzbWEG0%2FW%2BK4w2xVBcyGiv0dLOUFuXqixTCBv2veTIfXqC4KtND8%2BdfMw8NPlKShxZLFqHnt6VUJRS3dZ0mMLvpsOPmPogQzbFt",
    "VCG-天王殿天冠弥勒": "https://www.so.com/link?m=wq%2B1U%2B2nTkHhQYQi4dT%2BA3PGgYBNQoefKa2D5kLuMFf%2FdUniDy5Bd5V%2F%2FkXlL1y%2B0TeAtOL%2BJduBa96q4QyL759MIYJa7QfrOo3YGQ6HMldEF%2BfV9AG2qrg60pv6Yjy2iseCw7Hbru1F6hhSkIiJAmt1W9pe",
    "VCG-罗汉殿罗喉罗": "https://www.so.com/link?m=wZ%2FSHAyKHP2%2Be3iBwYU6d5Z3jegChWsdjpswsoM%2Fo8LtWsE9rOKjL2cY%2BNH9IEs65HWXuUUZSaujinzeKLbDW5tCa0mltKS%2BpfhtN5ethZ0FjeR2u9waQrgB13DAbfQC1kcHN7E22og1mFMavF1NwZWHi6ixqgG%2BZg",
    "知乎-罗汉殿地藏殿图赏": "https://www.so.com/link?m=wO5qbWkZGFC2t6S12R5wUrGRREOPOEyMcfh1zzUhn6vMjBZo4z%2FCG6qpjjf5C6KLvxHn%2By5eAL%2BVSFyss%2FvzGMWDBB5cAX1ExRnE2AfFJkcYTIekdsEJxvbMrloCl%2Bc2br7GwLdLvTGGHqr2TfGM%2FUljMhlhZ2hzl%",
    "B站-天王殿殿内塑像": "https://www.so.com/link?m=uCuySzaY1N07JqOaVUtzxwRC%2BqEAb2p%2FbEGxOW351LNW%2ByMmMCDWePeRoZkDy6CfZ9En8vS%2BawGBmgqO9medadM%2B23tOSsCstX2qplZfqpiOfVbhikQF9vwIFJjI8blUsryTptvlejInrLXtkTsJIE93SPKufpUyE84P",
    "渡海观音-释迦殿一叶观音": "https://www.so.com/link?m=wLDRZe2dOkD1I4zZs8iMQsOFV7trL0oL1TTpe%2FORHsknO6HUc1ebLSyVg9tTeGg%2BdxA0CB8KCL4v62%2B21B6n0Et7jl88YcRzZNqHC6V0e5NSb%2FyBheMTn6M8piFAcJypaL%2Bq8OSUM%2F70R6ycuxl7pyA3aQIGix%2FU",
}

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9'}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = urllib.request.build_opener(NoRedirect)
here = os.path.dirname(os.path.abspath(__file__))
out = io.open(os.path.join(here, 'resolved-urls.txt'), 'w', encoding='utf-8')
for name, url in LINKS.items():
    if 'so.com/link' not in url:
        out.write('%s\t(direct)\t%s\n' % (name, url))
        continue
    try:
        req = urllib.request.Request(url, headers=UA)
        try:
            resp = opener.open(req, timeout=20)
            out.write('%s\t%s\t%s\n' % (name, resp.status, resp.geturl()))
        except urllib.error.HTTPError as e:
            loc = e.headers.get('Location', '?')
            out.write('%s\t%s\t%s\n' % (name, e.code, loc))
    except Exception as e:
        out.write('%s\tERROR\t%s\n' % (name, e))
out.close()
print('done')
