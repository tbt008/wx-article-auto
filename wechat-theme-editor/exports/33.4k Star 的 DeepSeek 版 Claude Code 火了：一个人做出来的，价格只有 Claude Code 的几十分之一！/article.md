---
title: "33.4k Star 的 DeepSeek 版 Claude Code 火了：一个人做出来的，价格只有 Claude Code 的几十分之一！"
author: ""
account: "终码一生"
published_at: "2026年5月22日 23:09"
cover: "https://mmbiz.qpic.cn/mmbiz_jpg/wzfB4YnnqWpEg8cfz7rT256iauV31DtmSwgt7AV2qgT0icEsFwuPzD0sgArKaVCicRIQdcAdfPcRmWSic4CBTngDCCeChmrJf3z7ssukh8qmPlo/0?wx_fmt=jpeg"
source_url: "https://mp.weixin.qq.com/s/iuu8t14JUqJ2hAb-OqjCzA"
exported_at: "2026-05-23T18:18:27.554Z"
---
点击“终码一生”，关注，置顶公众号

每日技术干货，第一时间送达！

每个月在Claude Code上花200美金的人，最近都在关注一个项目。

它叫DeepSeek-TUI——一个跑在终端里的AI编程Agent。做的事和Claude Code一模一样，但底下接的是DeepSeek V4，价格只有Claude Code的几十分之一。

先看几个硬指标：

-   4个月——一个人从零干到v0.8.25
    

-   23.5k Star（截至2026年5月10日）——开源AI编程工具里增速最快的之一
    

-   价格：V4-Flash每百万token输出$0.28，比Claude Sonnet便宜95%以上
    

-   951次commit，1.9k forks，连续110天没断更
    

真正让人意外的不是这些数字，而是作者本人。

Hunter Bown——没有CS学位、没有大厂经历、简历上甚至没有“程序员”这三个字。本科音乐教育、硕士音乐教育、MBA、法学院专利法、当过三年乐队指挥。就是这么一个人，单枪匹马把Claude Code的价格打到了几十分之一，还让成千上万的开发者主动放弃了Cursor和Claude Code。

![图片](https://mmecoa.qpic.cn/mmecoa_png/NYQt9rr8A02C3T5QEAYDkicr7qUALPHCSStuKSuobXBHeoLkiaRVbicicYUibISUmZrzuuQXwVGBJc3W2zZOOo6iaECg/640?from=appmsg#imgIndex=0)

01

一个人加六个AI，干出两万Star

![图片](https://mmbiz.qpic.cn/sz_mmbiz_png/a5yW0MNUS2B35YuvvOcHKH4Nyc8qkXE92WGR1H2T2y4EV3SSq0OuwIKTOw0akzKow9ibibGyLJmw5fywKWgrwYRg/640?from=appmsg#imgIndex=1)

Claude Code背后是Anthropic几十人的工程团队。DeepSeek-TUI背后只有Hunter Bown一个人——加上六个AI。

翻一下commit记录会发现一些不寻常的东西：951次提交里，Hunter自己签了600次，剩下350次明确标注了Claude、Gemini、Qwen、Cursor、Copilot、Devin——六个不同的AI模型在不同阶段参与了开发。

这是2026年才能出现的开发模式：一个非科班出身的人负责判断和决策，一群AI负责执行。Hunter定架构、选方案、决定合并还是拒绝；AI写代码、修bug、补测试、写文档。他自己擅长“做什么”和“为什么”，AI擅长“怎么做”——分工就这么试出来了。

110天的进展速度一目了然：

时间

里程碑

1/20

v0.1.0 首发

1/30

v0.3.5：RLM并行 + MCP全协议

3/2

npm包上线

4/28

v0.7.0：Skills系统 + LSP内联诊断

5/1→5/4

4天10个版本（中文社区爆发）

5/10

v0.8.25，Star 23.5k

平均每天4.3次commit，连续110天没断过。

![图片](https://mmecoa.qpic.cn/mmecoa_png/NYQt9rr8A02C3T5QEAYDkicr7qUALPHCSStuKSuobXBHeoLkiaRVbicicYUibISUmZrzuuQXwVGBJc3W2zZOOo6iaECg/640?from=appmsg#imgIndex=2)

02

四天爆火的真正原因：本地化做得比中国团队还细

![图片](https://mmbiz.qpic.cn/sz_mmbiz_png/a5yW0MNUS2B35YuvvOcHKH4Nyc8qkXE92WGR1H2T2y4EV3SSq0OuwIKTOw0akzKow9ibibGyLJmw5fywKWgrwYRg/640?from=appmsg#imgIndex=3)

5月1日，一条用中文写的推文引爆了一切：

![图片](https://mmbiz.qpic.cn/sz_mmbiz_png/Lgu1K9Ehrgdg03vhsFuCooliabwT2VLwDoLdb1YyuTC6rM4zY4w76KZdR22uszLbCLEL25nlicrbNUfuQiciaSJksw/640?from=appmsg#imgIndex=4)

“我是DeepSeek的粉丝，一个人做了这个终端编程工具，专门适配DeepSeek V4。帮我扩散一下。”

Hunter管中国开发者叫“鲸鱼兄弟”（DeepSeek的logo是鲸鱼）。但真正让中文社区炸开的，不是“老外学中文”这种猎奇，而是他做的几件事——比大多数中国团队还细致：

-   完整的中文README——不是机翻，是DeepSeek翻的
    

-   TUI界面整个汉化，不是表层翻译
    

-   Release包托管在阿里云OSS和腾讯云COS——他知道中国开发者从GitHub下载慢
    

-   附上了清华TUNA镜像的Cargo配置
    

-   在X上用中文回复bug——Windows粘贴bug当天修、glibc兼容当天修、Markdown表格异常当天修
    

他不是碰巧在中国火了——他主动选择了从中国开始。

![图片](https://mmecoa.qpic.cn/mmecoa_png/NYQt9rr8A02C3T5QEAYDkicr7qUALPHCSStuKSuobXBHeoLkiaRVbicicYUibISUmZrzuuQXwVGBJc3W2zZOOo6iaECg/640?from=appmsg#imgIndex=5)

03

四个值得关注的架构判断

![图片](https://mmbiz.qpic.cn/sz_mmbiz_png/a5yW0MNUS2B35YuvvOcHKH4Nyc8qkXE92WGR1H2T2y4EV3SSq0OuwIKTOw0akzKow9ibibGyLJmw5fywKWgrwYRg/640?from=appmsg#imgIndex=6)

DeepSeek-TUI有一份正式的ARCHITECTURE.md文档。但比架构更值得讲的是四个设计判断——都是作者自己在使用过程中发现痛点然后亲手解决的。

判断一：三种工作模式

把AI的自主程度从一次性配置变成了动态选择：

模式

行为

适用场景

Plan

只读，不能改代码

接手新项目时快速了解全貌

Agent

每改一处停下来等审批

重构核心逻辑、改关键路径

YOLO

全自动，AI自己拆任务写代码跑测试

批量修bug、格式化代码

Claude Code的权限控制是一刀切——要么允许整类操作，要么不允许。但修一个typo不需要审批，重构入口函数需要审批。DeepSeek-TUI的模式切换更贴近真实的开发需求。

判断二：Side-git——AI的快照不污染你的仓库

用AI自动改代码最大的恐惧是“改坏了回不去”。DeepSeek-TUI的方案是：维护一套独立于用户仓库的.git快照。每轮AI操作前后自动打快照，出问题一键/restore回到上一轮。

关键是：AI的快照在旁路运行，你的git历史完全不受影响。你的commit还是你的，AI的所有试错都被隔离了。

判断三：RLM并行——一个大脑带一群工人

V4-Pro主模型负责拆解任务，最多同时调度16个V4-Flash子模型并行执行。真实场景：给一个五万行的项目做大重构——主模型拆成API层、数据库层、前端组件、测试、文档五块，五个子模型各领一块同时推进。

算一笔账：V4-Flash每百万token输出只要$0.28，16个并行跑下来，总费用也就一杯咖啡的钱。

和Claude Code的subagents比有什么不同？Claude Code的并行需要显式调用，而且子Agent走的还是同档模型，并行≠便宜。DeepSeek-TUI的RLM是自动调度加上主从异构——$0.28/百万token让“开16个一起跑”不再是成本问题。

判断四：LSP内联诊断——让AI长一双编译器的眼睛

每次代码修改后自动调用语言服务器做增量检查——rust-analyzer、pyright、gopls、clangd、typescript-language-server，诊断结果直接喂给模型。

模型改完代码的瞬间就知道有没有类型错误、未使用的变量、borrow checker警告——不用等到测试失败再回头修。

这四个设计单独看都不是创新，每个都有前例。但它们组合在一起的方式，透露出一个独立开发者的判断力——他知道自己用AI写代码时最大的痛点在哪儿，然后一个一个解决。

![图片](https://mmecoa.qpic.cn/mmecoa_png/NYQt9rr8A02C3T5QEAYDkicr7qUALPHCSStuKSuobXBHeoLkiaRVbicicYUibISUmZrzuuQXwVGBJc3W2zZOOo6iaECg/640?from=appmsg#imgIndex=7)

04

用之前需要知道的三个边界

![图片](https://mmbiz.qpic.cn/sz_mmbiz_png/a5yW0MNUS2B35YuvvOcHKH4Nyc8qkXE92WGR1H2T2y4EV3SSq0OuwIKTOw0akzKow9ibibGyLJmw5fywKWgrwYRg/640?from=appmsg#imgIndex=8)

边界一（最常见）：纯文本模型，不能看图

DeepSeek V4是纯文本模型。报错截图拖进去让AI分析？不行。设计师给了UI稿想一键生成前端代码？不行。终端输出乱码截个图诊断？也不行。

DeepSeek在4月29日开始灰度推送识图能力，但灰度不是全量，目前这仍然是真实短板。重度依赖截图驱动开发的场景，Claude仍然是更好的选择。

边界二（常见）：默认围绕DeepSeek V4优化

DeepSeek-TUI不是只能跑DeepSeek——README里列了多条provider：NVIDIA NIM、Fireworks、SGLang、vLLM、Ollama、任意OpenAI-compatible端点。

但“原厂体验”的差异是真实存在的：RLM并行调度、百万token上下文利用、Auto Mode自选模型，这些能力都是针对DeepSeek V4系列调优过的。换别的模型能跑，但达不到同等效果。

边界三（少见但破坏力大）：个人项目，零保障

DeepSeek-TUI是个人开源项目，MIT协议，没有官方背书。你可以随便用，但作者没有义务继续维护。

4天发10个版本的背面，是大部分版本在修hotfix。快速迭代的另一面是质量控制压力。截至发稿，issue数量已经过百——很多来自新用户的兼容问题和文档缺失。

但换个角度：Claude Code是商业产品，月付账单本身就是门槛。DeepSeek-TUI零元起步——风险类型不同，不能直接横向比较。

![图片](https://mmecoa.qpic.cn/mmecoa_png/NYQt9rr8A02C3T5QEAYDkicr7qUALPHCSStuKSuobXBHeoLkiaRVbicicYUibISUmZrzuuQXwVGBJc3W2zZOOo6iaECg/640?from=appmsg#imgIndex=9)

05

门槛塌了

![图片](https://mmbiz.qpic.cn/sz_mmbiz_png/a5yW0MNUS2B35YuvvOcHKH4Nyc8qkXE92WGR1H2T2y4EV3SSq0OuwIKTOw0akzKow9ibibGyLJmw5fywKWgrwYRg/640?from=appmsg#imgIndex=10)

回头再看Hunter Bown这个人——没有CS学位、没有大厂经历、三年乐队指挥背景。四个月、一个人、用Rust写出了Claude Code级别的终端编程Agent——33k Star、价格只有几十分之一。

这个故事真正的冲击力在于它回答了一个问题：构建一个AI编程工具的门槛到底有多高？

2025年的答案：需要一家像Anthropic这样的公司。2026年的答案：一个人，知道自己要什么，会指挥AI——就够了。

最戳我的一个细节：项目Star飙到两万的那几天，Hunter还在修一个glibc兼容性bug。GitHub profile上一片空白——没有爆火后的公关式更新，没有“building the future”之类的口号——就是闷头干自己的事。

四个月，一个人，把AI编程工具的价格拉到了原来的几十分之一——顺手证明了这件事不再需要一家公司。

开源地址：https://github.com/Hmbown/DeepSeek-TUI

—END—

**PS：防止找不到本篇文章，可以收藏点赞，方便翻阅查找哦。**

往期推荐

[

开源了！Claude Code 最佳实践 60 天斩获 54k Star，前后端开发直接起飞了！

](https://mp.weixin.qq.com/s?__biz=MzU2OTMyMTAxNA==&mid=2247539526&idx=1&sn=95c251996a7e1071ad538640d103aa2a&scene=21#wechat_redirect)

[

IDEA 里跑 Claude Code 和 Codex 的最佳搭子，3.3k Star 开源免费太爽了！

](https://mp.weixin.qq.com/s?__biz=MzU2OTMyMTAxNA==&mid=2247539466&idx=1&sn=fff0eb8416b8c05312215ef2ecc0a9d6&scene=21#wechat_redirect)

[

Spring Boot 菜单无限层级，别再只会用 parent\_id 了！多种建设方案？

](https://mp.weixin.qq.com/s?__biz=MzU2OTMyMTAxNA==&mid=2247539466&idx=2&sn=8a9f82c7c03ff57839f964f82b3185f7&scene=21#wechat_redirect)

[

别再被“PG完爆MySQL”洗脑了，看看大厂真正在用什么

](https://mp.weixin.qq.com/s?__biz=MzU2OTMyMTAxNA==&mid=2247539451&idx=1&sn=0d112632fa4446d79209b485d1177f4d&scene=21#wechat_redirect)

[

从1.4G到22M：我把一个React应用的Docker镜像压了98%

](https://mp.weixin.qq.com/s?__biz=MzU2OTMyMTAxNA==&mid=2247539451&idx=2&sn=815756aa1497dc20421efd9c44ea0fb1&scene=21#wechat_redirect)

[

再见Navicat！这款25.4kStar国产AI数据库工具，AI写SQL+17种库覆盖太狠了

](https://mp.weixin.qq.com/s?__biz=MzU2OTMyMTAxNA==&mid=2247539432&idx=1&sn=10c6c7f36aea07940b6b173c90f2fa34&scene=21#wechat_redirect)
