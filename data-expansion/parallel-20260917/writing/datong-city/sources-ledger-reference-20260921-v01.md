# datong-city 台账引用路径明示 + v06 新增断言差异表（2026-09-21 v01）

目的：落实 parent-review-20260917-v11"新版迁目录后'同目录 sources.json'等相对引用失效，需明确旧台账实际路径"与 guidance v11"新目录用明确路径引用旧台账，并在自己的目录补新增断言差异表，不写不存在的'同目录 sources.json'"。

当前候选稿：`data-expansion/parallel-20260917/writing/datong-city/datong-city-full-guide-20260917-v06.md`（sha256 `f12617443a99f15893b9b5655f2e8936835f7d5135162cc1b7c0ab40760777e9`，awaiting_parent_review）。本文件不改动 v06 哈希；v06 文本中"同目录"字样的订正排入下一次正文修订（见 §4）。

## 1. v06 相对引用 → 实际路径对照（2026-09-21 逐一核实存在并哈希）

| v06 中的写法 | 实际路径（仓库根相对） | sha256 | 状态 |
|---|---|---|---|
| 同目录 `sources.json`（状态段、§资料记录、"台账全文见 sources.json"） | `data-expansion/longrun-20260915/datong-city/sources.json` | `40f4b4b1e91952b1a1a31e7131972c847275790e47066fdf14463de566dcfff7` | 存在：27 个来源 + C01 起断言台账（含定位引文） |
| 大纲 `datong-city-outline-20260915-v01.md` | `data-expansion/longrun-20260915/datong-city/datong-city-outline-20260915-v01.md` | `5a5bd96ce6caaa4816fc1344ece7bf0edf661756e44c9f92051f4b7dfbdd3c4a` | 存在 |
| `review-ack-20260916.json` | `data-expansion/longrun-20260915/datong-city/review-ack-20260916.json` | `f793dc0fe677c4ed9d0a7e5481851db4f8200868571d3e7977fe3c8513c046a2` | 存在 |
| `integration-plan-20260915.md` | `data-expansion/longrun-20260915/datong-city/integration-plan-20260915.md` | `5068c238159038b5d149c976f6b3c6d51287f228c3e2d8d0ab0919c09873f366` | 存在 |
| `audio/20260915-full-v01`（制作备注） | `data-expansion/longrun-20260915/datong-city/audio/20260915-full-v01/manifest.json` | `b9898788405949aa74528173a5e53d79f656b8c85746d521b8f66558fe075356` | 存在；2026-09-16 起 text_revision_pending，不覆盖 |
| 地图来源 route-layout-proposal-20260916.json | `data-expansion/longrun-20260915/datong-city/map-source/route-layout-proposal-20260916.json` | `1cc59532bc10791ec479d6055d7143b02f31cc98482f85834248c6d7a3f7cee9` | 存在 |
| 地图来源 datong-city-geo-20260916.json | `data-expansion/longrun-20260915/datong-city/map-source/datong-city-geo-20260916.json` | `fea94a7db1cb83f75921c5fb7fe284ca3a699bc1d82c5c77b09b5f079b51d4d3` | 存在 |
| 华严寺研究包 | `data-expansion/longrun-20260915/datong-city/research-huayansi-20260915.md` | `dac4d2e9e9977d4a7e591afcb690141d6f1f7497a192ed135d5602d8b07a6309` | 存在 |

旧全稿 v01–v05、各轮 evaluation、parent-review v01–v11 均在 `data-expansion/longrun-20260915/datong-city/`（只读）。writing 通道目录没有、也不复制任何 sources.json 副本；引用一律走上述明确路径。

## 2. v06 vs v05 新增/加强断言差异表（guidance v08 要求）

比对对象：`longrun-20260915/datong-city/datong-city-full-guide-20260916-v05.md`（`e6e8c4bb6251def6f3bcc585ea82f0d771babfe4ff5061e6eb9e37aec7da41b8`）与 v06（`f1261744…`）。2026-09-21 全文 diff 复核：差异共 5 块——文件头版本/状态行、3.5 一句、断言记录新增 C107 一条、制作备注绑定单元计数、Changelog 新增 v06 条目。

| 类别 | 内容 | 新断言? | 来源 |
|---|---|---|---|
| 播读正文 | 3.5 删"要走上十来分钟"，保留"下一站去古城东边的和阳街，看一面明代的墙" | 否（纯删除，方向与对象沿用 4.1 既有口径） | —（删除项） |
| 断言记录 | 新增 C107（记录该删除及核源结论） | 否（元记录） | — |
| 非播读区 | 头部状态、绑定单元计数（变 19/未变 9）、Changelog | 否 | — |

**结论：v06 相对 v05 新增/加强断言 = 0 条。**（与 v06 Changelog 自述一致，本轮独立 diff 复核确认。）

## 3. 核源抽查：C107 的删除依据（2026-09-21 实开 sources.json 复核）

- `sources.json` 全文检索"十来分钟"：**0 命中**——被删句确无来源支撑。
- "十几分钟"仅 1 处：断言 **C05**（串场章）"九龙壁向西第一个路口左转，步行十几分钟即到善化寺"，来源 **S2**《善化寺（大同）》山西省人民政府页（2026-09-15 opened，`status: verified`，note"具体步行距离待地图阶段以 OSM 坐标复算"）。C05/C106 口径与 v06 自述一致。
- 结论：v06 删 3.5 无据步行时长、保留 5.x 有来源表述的处理有依据；S2 为省政府旧页，其交通信息的现时性在 v09/v11 动态信息规则下仍属"以现场公告为准"覆盖范围，未写成确定口令。

## 4. 待办（不本轮执行）

- **DOC-REF-01**：下一次正文修订版（v07）中，把 v06 状态段、§资料记录、§断言记录三处"同目录 `sources.json`"及 `audio/20260915-full-v01` 等相对写法改为 §1 的明确路径；播读正文不动。为避免审稿中途更换评审对象，本轮不触碰 v06 哈希。
