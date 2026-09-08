#!/usr/bin/env bash
set -u
ROUTES="yungang datong-city datong-wall datong-axis xuankong-temple datong-museum pingyao shuanglin-temple zhenguo-temple qiao-compound wang-compound zhangbi-fortress jinci shanxi-museum yongzuo-shuangta tianlongshan fucheng-walk guxiancheng wutai foguang-temple nanchan-temple xinzhou-ancient-city yanmenguan-pass daixian-ancient-city yingxian-pagoda chongfu-temple shuozhou-old-city jingtu-temple guangwu-great-wall shahukou-west yongle-murals haizhou-guandi pujiu-temple guanque-tower pujin-ferry feiyun-tower beijing-axis beijing-hutong beijing-forbidden-city beijing-temple-of-heaven beijing-summer-palace beijing-lama-confucius shanghai-bund shanghai-shikumen shanghai-yuyuan shanghai-longhua shanghai-wukang shanghai-suzhou-creek xian-wall xian-muslim-quarter xian-dayan-pagoda xian-xiaoyan-temple xian-daming-palace xian-qinglong-temple chengdu-tea chengdu-wenshu-taikoo chengdu-dufu chengdu-jinsha chengdu-qingyang chengdu-dujiangyan hangzhou-westlake hangzhou-canal hangzhou-lingyin hangzhou-hefang hangzhou-liangzhu hangzhou-qiantang suzhou-garden suzhou-shantang suzhou-liuyuan suzhou-hanshan suzhou-panmen suzhou-canglang nanjing-wall nanjing-qinhuai nanjing-mingxiaoling nanjing-linggu nanjing-yihe nanjing-chaotiangong guilin-river guilin-yangshuo guilin-wangcheng guilin-lingqu guilin-daxu guilin-gongcheng chongqing-hill chongqing-ciqikou chongqing-dazu chongqing-diaoyucheng chongqing-huguang chongqing-baidicheng guangzhou-xiguan guangzhou-yuexiu guangzhou-chen-clan guangzhou-twin-temples guangzhou-nanyue-beijinglu guangzhou-shishi-yanjiang"
FAILED=0
for r in $ROUTES; do
  echo "== $r =="
  node scripts/export-audio-assets.mjs --route="$r" --engine=edge --stop=all --intro >> "scripts/export-flow-$r.log" 2>&1
  if [ $? -ne 0 ]; then echo "FAILED: $r"; FAILED=1; fi
done
echo "REGEN_DONE failed=$FAILED"
