# -*- coding: utf-8 -*-
"""为公众号文章《AI 味儿从何而来》生成可视化图。
数据来自 linguistic-study/results/（见 REPORT.md）。
用法: .venv-tts/Scripts/python.exe linguistic-study/wechat_charts.py
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager

ROOT = Path(__file__).parent
OUT = ROOT.parent / "wechat-article" / "images"
OUT.mkdir(parents=True, exist_ok=True)

# 中文字体
for name in ["Microsoft YaHei", "SimHei", "PingFang SC"]:
    if any(f.name == name for f in font_manager.fontManager.ttflist):
        plt.rcParams["font.family"] = name
        break
plt.rcParams["axes.unicode_minus"] = False

AI = "#D2604C"      # 受约束 AI：暖红
HUMAN = "#2E5A88"   # 人类：藏蓝
BASE = "#9A9A9A"    # 通用 AI：灰
BG = "#FAFAF7"


def style(ax, title, ylabel=None, note=None):
    ax.set_title(title, fontsize=20, pad=16, fontweight="bold", color="#222")
    ax.set_facecolor(BG)
    for s in ["top", "right"]:
        ax.spines[s].set_visible(False)
    for s in ["left", "bottom"]:
        ax.spines[s].set_color("#CCCCCC")
    ax.tick_params(labelsize=14, colors="#444")
    if ylabel:
        ax.set_ylabel(ylabel, fontsize=13, color="#666")
    if note:
        ax.annotate(note, xy=(0.5, -0.16), xycoords="axes fraction",
                    ha="center", fontsize=11, color="#999")


def bars(ax, labels, series, colors, legend, unit=""):
    """series: list of lists, 每个元素是一组（一个颜色）。"""
    import numpy as np
    n, g = len(labels), len(series)
    x = np.arange(n)
    w = 0.7 / g
    for i, vals in enumerate(series):
        b = ax.bar(x + (i - (g - 1) / 2) * w, vals, w * 0.9,
                   color=colors[i], label=legend[i])
        for rect, v in zip(b, vals):
            ax.annotate(f"{v:g}{unit}", (rect.get_x() + rect.get_width() / 2, v),
                        xytext=(0, 4), textcoords="offset points",
                        ha="center", fontsize=12, color="#444")
    ax.set_xticks(x)
    ax.set_xticklabels(labels)
    ax.legend(fontsize=13, frameon=False)
    ax.set_ylim(0, max(max(s) for s in series) * 1.22)


def save(fig, name):
    fig.savefig(OUT / name, dpi=150, bbox_inches="tight", facecolor=BG)
    plt.close(fig)
    print("saved", name)


# ---- 图 1：模板复用 ----
fig, ax = plt.subplots(figsize=(7.2, 4.2))
b = ax.bar(["AI 导览稿\n34.6 万字", "人类游记\n14 万字"], [26.47, 0.0],
           color=[AI, HUMAN], width=0.45)
ax.annotate("26.47%", (0, 26.47), xytext=(0, 6), textcoords="offset points",
            ha="center", fontsize=22, fontweight="bold", color=AI)
ax.annotate("0%", (1, 0.3), xytext=(0, 6), textcoords="offset points",
            ha="center", fontsize=22, fontweight="bold", color=HUMAN)
style(ax, "超过四分之一的 AI 文稿是「复读」", "全文中被重复模板覆盖的比例")
ax.set_ylim(0, 31)
ax.annotate("「全景一张、细节一张，够了就把手机收起来」\n这句话在 482 个景点里一字不差地出现了 482 次",
            xy=(0.5, 0.62), xycoords="axes fraction", ha="center",
            fontsize=12, color="#666")
save(fig, "fig1-template.png")

# ---- 图 2：标点指纹 ----
fig, ax = plt.subplots(figsize=(7.2, 4.4))
labels = ["破折号 ——", "冒号 ：", "问号 ？", "感叹号 ！", "省略号 ……"]
ai_v = [5.54, 7.72, 0.09, 0.0, 0.003]
hu_v = [0.73, 1.50, 1.72, 1.13, 0.24]
bars(ax, labels, [ai_v, hu_v], [AI, HUMAN], ["AI 导览稿", "人类游记"])
style(ax, "标点符号是指纹", "每千字出现次数",
      "AI 靠冒号和破折号「外挂」句子；人类会提问、会惊叹、会欲言又止")
save(fig, "fig2-punctuation.png")

# ---- 图 3：谁在说话 ----
fig, ax = plt.subplots(figsize=(7.2, 4.2))
labels = ["「你」", "「我」"]
ai_v = [9.08, 3.38]
hu_v = [1.79, 11.09]
bars(ax, labels, [ai_v, hu_v], [AI, HUMAN], ["AI 导览稿", "人类游记"])
style(ax, "AI 指挥你，人类讲自己", "每千字出现次数",
      "AI 的「我」是报幕员；人类的「我」会记错、会累、会改变主意")
save(fig, "fig3-person.png")

# ---- 图 4：感官通道 ----
fig, ax = plt.subplots(figsize=(7.2, 4.2))
labels = ["视觉", "听觉", "触觉", "嗅觉/味觉"]
ai_v = [24.0, 4.64, 0.38, 0.31]
hu_v = [7.78, 0.95, 1.25, 0.82]
bars(ax, labels, [ai_v, hu_v], [AI, HUMAN], ["AI 导览稿", "人类游记"])
style(ax, "AI 只有「看」，没有「碰」", "感官动词密度（每千字）",
      "AI 的视觉词 97% 是「看这里」式指令；人类写得出冻住的香蕉和砸冰的抹布")
save(fig, "fig4-senses.png")

# ---- 图 5：消失的结构 ----
fig, ax = plt.subplots(figsize=(7.2, 4.2))
labels = ["让步句\n「虽然…但是」", "疑问句", "连词\n（因为/所以/但是…）"]
ai_v = [0.0, 1.66, 1.48]
hu_v = [12.1, 50.7, 4.08]
bars(ax, labels, [ai_v, hu_v], [AI, HUMAN], ["AI 导览稿", "人类游记"])
style(ax, "消失的结构：不反驳、不提问、不拐弯", "每千句（连词为每千字）")
ax.annotate("让步是对反证的预支——导览稿的世界观里没有反证的位置",
            xy=(0.5, -0.30), xycoords="axes fraction",
            ha="center", fontsize=11, color="#999")
save(fig, "fig5-structure.png")

# ---- 图 6：三道防线 ----
fig, axes = plt.subplots(1, 2, figsize=(7.2, 4.0), sharey=False)
import numpy as np
# 左：压住了（抒情层）
ax = axes[0]
labels = ["感叹号", "「不仅…更」", "景物拟人"]
gen = [7.43, 0.96, 0.72]
con = [0.0, 0.0, 0.01]
hum = [1.13, 0.02, 0.05]
x = np.arange(3); w = 0.24
for i, (vals, c, lab) in enumerate([(gen, BASE, "通用 AI"), (con, AI, "本项目 AI"), (hum, HUMAN, "人类")]):
    ax.bar(x + (i - 1) * w, vals, w * 0.9, color=c, label=lab)
ax.set_xticks(x); ax.set_xticklabels(labels, fontsize=12)
ax.set_title("写作手册压住了：抒情层", fontsize=14, fontweight="bold", pad=10)
ax.legend(fontsize=10, frameon=False, loc="upper right")
# 右：没防住（结构层）
ax = axes[1]
labels = ["破折号", "冒号", "问号"]
gen = [3.12, 4.55, 0.48]
con = [5.54, 7.72, 0.09]
hum = [0.73, 1.50, 1.72]
for i, (vals, c, lab) in enumerate([(gen, BASE, "通用 AI"), (con, AI, "本项目 AI"), (hum, HUMAN, "人类")]):
    ax.bar(x + (i - 1) * w, vals, w * 0.9, color=c, label=lab)
ax.set_xticks(x); ax.set_xticklabels(labels, fontsize=12)
ax.set_title("没防住：结构层", fontsize=15, fontweight="bold", pad=12)
for ax in axes:
    ax.set_facecolor(BG)
    for s in ["top", "right"]:
        ax.spines[s].set_visible(False)
    for s in ["left", "bottom"]:
        ax.spines[s].set_color("#CCCCCC")
    ax.tick_params(labelsize=11, colors="#444")
fig.suptitle("辞藻管得住，角色管不住（每千字）", fontsize=18, fontweight="bold", y=1.12)
fig.subplots_adjust(top=0.88, wspace=0.3)
save(fig, "fig6-defense.png")
