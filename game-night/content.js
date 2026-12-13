window.GAME_NIGHT = {
  games: {
    spy: {
      zh: '谁是卧底', en: 'Who Is the Spy', tagline: ['说的是同一种东西吗？', 'Are we talking about the same thing?'],
      facts: [['6–10人', '6–10 players'], ['约30分钟 · 2–3局', 'About 30 min · 2–3 rounds'], ['每次发言20秒', '20 seconds per turn']],
      steps: [
        ['手机查看秘密词', 'Check your secret word on your phone', '平民拿到同一个词，卧底拿到相似但不同的词。手机只显示自己的中英文词语，看完隐藏。', 'Civilians share one word. Spies get a similar word. Your phone shows only your own bilingual word. Hide it after checking.'],
        ['轮流描述', 'Describe in turns', '每人20秒用英语描述；不能直接说出词语、中文翻译或拼写。', 'Describe your word in English for 20 seconds. Do not say the word, its Chinese translation, or its spelling.'],
        ['讨论并举手投票', 'Discuss and vote', '自由讨论60秒，再举手选出可疑玩家。最高票者出局并公布阵营。', 'Discuss for 60 seconds, then vote by a show of hands. The player with the most votes leaves and reveals their team.'],
        ['继续寻找卧底', 'Keep looking for the spy', '平票者重新发言再投；再次平票，本轮无人出局。未分胜负就继续。', 'Tied players speak again before a second vote. Another tie means no elimination. Continue until a team wins.']
      ],
      wins: [
        ['平民获胜：找出全部卧底。', 'Civilians win by eliminating every spy.'],
        ['卧底获胜：存活到场上只剩3人，或卧底人数达到平民人数。', 'Spies win if a spy survives with only three players left, or if spies equal civilians in number.']
      ],
      extra: [
        ['6–8人设1名卧底；9–10人设2名卧底。', 'Use one spy for 6–8 players and two spies for 9–10 players.'],
        ['平票重述建议每人20秒，由主持人执行。', 'For a tied vote, the suggested repeat description is 20 seconds per tied player. The host leads it.'],
        ['出局后不再投票或担任翻译，仍可查看表达提示。', 'Eliminated players stop voting or translating, but may still read the language tips.'],
        ['单局超时仍未分出胜负，记为平局。', 'If the time limit is reached without a winner, the round is a draw.'],
        ['现场举手投票，主持人点选出局玩家。系统按本活动规则判定胜负，结束后公开词语和卧底号码。', 'Vote by a show of hands. The host marks eliminations. The system checks the win rules and reveals words and spies at the end.']
      ],
      phrases: [
        ['It is something people use every day.', '这是人们每天都会用到的东西。'],
        ['You can usually find it at home.', '你通常可以在家里找到它。'],
        ['It reminds me of weekends.', '它让我想起周末。'],
        ['It is similar to that, but a little different.', '它和那个相似，但有点不同。'],
        ['Could you be more specific?', '你能说得更具体一点吗？'],
        ['Your description sounds different from ours.', '你的描述听起来和我们的不太一样。'],
        ['That description could fit many things.', '很多东西都符合这个描述。'],
        ['I am voting for player three.', '我要投3号玩家。']
      ],
      presets: [['个人描述', 'Description', 20], ['自由讨论', 'Discussion', 60], ['平票重述', 'Tie-break description', 20]],
      cues: [
        ['Please look at your own word card.', '请查看自己的词卡。'],
        ['Do not show your word to anyone.', '不要让其他人看到你的词语。'],
        ['Describe your word without saying it.', '请描述你的词语，不要直接说出来。'],
        ['You have twenty seconds.', '你有20秒时间。'],
        ['It is time to discuss.', '请开始讨论。'],
        ['Please vote by a show of hands.', '请举手投票。'],
        ['The vote is tied. Please describe again.', '平票了，请重新描述。'],
        ['Please reveal your team.', '请公布你的阵营。']
      ]
    },
    werewolf: {
      zh: '狼人杀', en: 'Werewolf', tagline: ['谁的话，值得相信？', 'Whose story do you trust?'],
      facts: [['6–10人 · 无警长', '6–10 players · No sheriff'], ['约60分钟 · 1–2局', 'About 60 min · 1–2 rounds'], ['每次发言45秒', '45 seconds per turn']],
      steps: [
        ['领取秘密身份', 'Receive your secret role', '系统按人数随机发放手机身份。首夜狼人只认队友，预言家查验；女巫和守卫不行动。', 'Roles are dealt privately to phones. On the first night, wolves meet teammates and the seer checks a player. The witch and guard do not act.'],
        ['后续夜间行动', 'Act on later nights', '天黑闭眼，依次由守卫、狼人、女巫、预言家行动。技能目标在线下指认。', 'Close your eyes. The guard, wolves, witch, and seer act in that order. Choose targets in person.'],
        ['天亮发言', 'Speak during the day', '公布夜间结果，结算猎人技能。每人45秒英文发言，再进行2分钟自由讨论。', 'Announce the night result and resolve the hunter skill. Each player speaks in English for 45 seconds, followed by two minutes of discussion.'],
        ['投票并结算', 'Vote and resolve skills', '举手投票，最高票者出局，必要时结算猎人。所有技能结算后判胜负，未结束则再次入夜。', 'Vote by a show of hands. The top-voted player leaves; resolve the hunter if needed. Check for a winner after all skills, or begin another night.']
      ],
      wins: [
        ['好人获胜：淘汰全部狼人。', 'The good team wins by eliminating every werewolf.'],
        ['狼人获胜：狼人数量达到或超过好人数量。', 'Werewolves win when their number equals or exceeds the number of good players.']
      ],
      extra: [
        ['女巫有一瓶解药和一瓶毒药，每瓶整局只用一次；不能自救，同一晚不能用两瓶药。', 'The witch has one antidote and one poison, each usable once per game. The witch cannot save herself or use both potions in one night.'],
        ['守卫可守自己，但不能连续两晚守同一人。守卫和女巫同时救同一人，不导致死亡。', 'The guard may protect themselves, but not the same player on consecutive nights. Protecting and healing the same player does not kill them.'],
        ['猎人被投票淘汰或被狼人淘汰时可带走一人；被女巫毒死不能开枪。', 'The hunter may eliminate one player when voted out or killed by wolves, but cannot shoot after being poisoned.'],
        ['平票者各有30秒辩护，之后重新投票；再次平票则无人出局。', 'Tied players each get 30 seconds to defend themselves before another vote. Another tie means no elimination.'],
        ['白天被投票淘汰者有30秒遗言。身份到游戏结束后统一公开。', 'A player voted out during the day has 30 seconds for last words. Roles are revealed at the end of the game.'],
        ['出局玩家不再参与推理、投票或翻译，不给场内玩家提示。', 'Eliminated players must not discuss, vote, translate, or give hints to active players.'],
        ['首夜平安：保证每个人先获得一次发言机会。没有警长竞选。', 'The first night has no deaths so everyone gets an initial speaking turn. There is no sheriff election.'],
        ['所有技能结算完成后再判胜负；单局超时未分胜负则记为平局。', 'Check for a winner after all skills have resolved. A round without a winner at its time limit is a draw.']
      ],
      phrases: [
        ["I'm just a villager.", '我只是一个村民。'], ["I'm the seer.", '我是预言家。'],
        ["I don't trust you.", '我不相信你。'], ["You're acting suspiciously.", '你的行为很可疑。'],
        ["What's your reason?", '你的理由是什么？'], ["That doesn't make sense.", '这不合逻辑。'],
        ["I'm telling the truth.", '我说的是真话。'], ['I agree with you.', '我同意你的观点。'],
        ['You have no evidence.', '你没有证据。'], ["You're lying.", '你在撒谎。'],
        ['Trust me.', '相信我。'], ["I'm voting for player three.", '我要投3号玩家。']
      ],
      presets: [['个人发言', 'Speaking turn', 45], ['自由讨论', 'Discussion', 120], ['平票辩护', 'Tie-break defense', 30], ['遗言', 'Last words', 30]],
      cues: [
        ['Everyone, close your eyes.', '天黑请闭眼。'], ['Guard, wake up.', '守卫请睁眼。'],
        ['Who would you like to protect?', '你想保护谁？'], ['Guard, close your eyes.', '守卫请闭眼。'],
        ['Werewolves, wake up.', '狼人请睁眼。'], ['Choose your target.', '请选择目标。'],
        ['Werewolves, close your eyes.', '狼人请闭眼。'], ['Witch, wake up.', '女巫请睁眼。'],
        ['Would you like to save this player?', '你要救这名玩家吗？'], ['Would you like to use your poison?', '你要使用毒药吗？'],
        ['Witch, close your eyes.', '女巫请闭眼。'], ['Seer, wake up.', '预言家请睁眼。'],
        ['Who would you like to check?', '你想查验谁？'], ['Seer, close your eyes.', '预言家请闭眼。'],
        ['Everyone, wake up.', '天亮了。'], ['Nobody died last night.', '昨晚是平安夜。'],
        ['Hunter, would you like to shoot?', '猎人是否发动技能？'], ["It's time to discuss.", '请开始讨论。'],
        ['Defend yourself.', '请为自己辩护。'], ["Let's vote.", '请投票。'], ['Any last words?', '有什么遗言吗？']
      ]
    }
  },
  roles: [
    ['狼人', 'Werewolf', '每晚共同淘汰一名玩家，白天隐藏身份、误导好人。', 'Together, eliminate one player each night. Hide your role and mislead the good team during the day.'],
    ['预言家', 'Seer', '每晚可以查验一名玩家是否为狼人。', 'Check whether one player is a werewolf each night.'],
    ['女巫', 'Witch', '一瓶解药救人，一瓶毒药淘汰一人；每瓶整局只能用一次。', 'One antidote saves a player; one poison eliminates a player. Each potion is usable once per game.'],
    ['猎人', 'Hunter', '出局时可选择带走一人；被毒死时不能发动。', 'When eliminated, you may take one player with you, unless you were poisoned.'],
    ['守卫', 'Guard', '每晚保护一人免受狼人攻击，不能连续两晚守同一人。', 'Protect one player from wolves each night. You cannot protect the same player on consecutive nights.'],
    ['村民', 'Villager', '没有特殊技能，通过观察、推理和投票找出狼人。', 'No special skill. Find wolves through observation, reasoning, and voting.']
  ],
  setup: [[6,2,1,1,1,0,1], [7,2,1,1,1,0,2], [8,2,1,1,1,1,2], [9,3,1,1,1,1,2], [10,3,1,1,1,1,3]],
  challenges: {
    red: [
      ['五词封印', 'Five Words', '每句话最多使用5个英文单词。', 'Use no more than five words per sentence.', 'People drink it every morning.', '人们每天早上喝它。'],
      ['灵魂发问', 'Questions Only', '只能使用疑问句发言。', 'Speak only in questions.', 'Why should anyone trust that?', '为什么大家应该相信那个说法？'],
      ['时态封印', 'Past Tense', '陈述句只能使用过去时。', 'Use the past tense for every statement.', 'I saw something suspicious.', '我看到了可疑的事情。'],
      ['禁词挑战', 'Forbidden Words', '不能使用 think（认为）、because（因为）、maybe（也许）。', 'Do not use think, because, or maybe.', 'That story sounds strange.', '那个说法听起来很奇怪。'],
      ['代词封印', 'No Pronouns', '不能使用 I（我）、you（你）、he（他）、she（她）、we（我们）、they（他们）。', 'Do not use I, you, he, she, we, or they.', 'Player three sounds suspicious.', '3号玩家听起来很可疑。']
    ],
    yellow: [
      ['英伦腔', 'British Accent', '试着用英式口音说。不要求标准，不喜欢可以换。', 'Try a British accent. It need not be perfect; you may change the task.', 'That is rather interesting.', '那可真有意思。'],
      ['美式腔', 'American Accent', '试着用美式口音说。不要求标准，不喜欢可以换。', 'Try an American accent. It need not be perfect; you may change the task.', 'That sounds pretty interesting.', '那听起来挺有意思。'],
      ['新闻主播', 'News Anchor', '像播报新闻一样，认真地发言。', 'Deliver your turn as a serious news report.', 'Breaking news: player three looks suspicious.', '突发新闻：3号玩家看起来很可疑。'],
      ['机器人', 'Robot', '使用机械、毫无感情的语调发言。', 'Use a mechanical voice with no emotion.', 'Processing. That answer is suspicious.', '正在处理。那个答案很可疑。'],
      ['失恋模式', 'Broken Heart', '用悲伤、委屈的语气发言。', 'Speak as if you feel sad and heartbroken.', "I can't believe this happened again.", '我不敢相信这又发生了。'],
      ['权威专家', 'Professor', '像专家一样，一本正经地解释。', 'Speak with the serious confidence of an expert.', 'The evidence clearly supports this conclusion.', '证据明确支持这个结论。']
    ]
  },
  helpCards: [
    ['专属翻译官', 'Translator', '请一名玩家把自己的中文发言翻译成英文，不改变原意。', 'Ask a player to translate your Chinese statement into English without changing its meaning.'],
    ['我的嘴替', 'Spokesperson', '请一名玩家帮自己组织语言、表达观点。', 'Ask a player to help organize and express your own ideas.'],
    ['听力外挂', 'Listening Help', '请一名玩家用中文解释刚才没听懂的话。', 'Ask a player to explain something you did not understand in Chinese.'],
    ['词汇救援', 'Keyword Help', '向主持人求助，获得3个英文词及对应中文提示。', 'Ask the host for three English keywords with Chinese meanings.'],
    ['时间加倍', 'Double Time', '本次标准发言时长翻倍，只能加倍一次。', 'Double the standard time for this speaking turn, once only.']
  ],
  demoSpyHints: [
    ['词汇 · Vocabulary','aroma','香气'],
    ['词汇 · Vocabulary','hot / iced','热的 / 冰的'],
    ['词汇 · Vocabulary','a cup','一杯'],
    ['句子 · Sentence','People often buy it on their way to work.','人们常在上班途中买它。'],
    ['句子 · Sentence','Some people prefer it with less sugar.','有人喜欢少糖的。'],
    ['句子 · Sentence','It can be part of a daily routine.','它可以是日常习惯的一部分。']
  ],
  phoneHints: {
    spy: [
      ['词汇 · Vocabulary','similar / different','相似的 / 不同的'],
      ['词汇 · Vocabulary','usually / sometimes','通常 / 有时'],
      ['句型 · Sentence','People use it to …','人们用它来……'],
      ['句型 · Sentence','You can find it in …','你可以在……找到它。'],
      ['句型 · Sentence','It reminds me of …','它让我想起……'],
      ['句型 · Sentence','Could you be more specific?','你能说得更具体一点吗？']
    ],
    werewolf: [
      ['词汇 · Vocabulary','suspicious / evidence','可疑的 / 证据'],
      ['词汇 · Vocabulary','trust / doubt','相信 / 怀疑'],
      ['句型 · Sentence','I suspect player …','我怀疑……号玩家。'],
      ['句型 · Sentence','My reason is …','我的理由是……'],
      ['句型 · Sentence','I agree with player …','我同意……号玩家的观点。'],
      ['句型 · Sentence','I am voting for player …','我要投……号玩家。']
    ]
  },
  supportPhrases: [
    ['Could you say that again, please?', '可以请你再说一遍吗？'],
    ['Could you speak a little more slowly?', '可以请你说慢一点吗？'],
    ['How do you say this in English?', '这个用英语怎么说？'],
    ['I need help expressing this.', '我需要帮助表达这句话。']
  ]
};
