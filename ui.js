import config from "./config.js";

export const ui = {
    botName: "𝗫𝗠𝗗 𝗔𝗗𝗛𝗜",
    version: "1.0.0",
    runtime: "Node.js",

    // Styled text (Unicode bold/italic අකුරු)
    bold(text) {
        const map = {
            a:"𝗮",b:"𝗯",c:"𝗰",d:"𝗱",e:"𝗲",f:"𝗳",g:"𝗴",h:"𝗵",i:"𝗶",j:"𝗷",
            k:"𝗸",l:"𝗹",m:"𝗺",n:"𝗻",o:"𝗼",p:"𝗽",q:"𝗾",r:"𝗿",s:"𝘀",t:"𝘁",
            u:"𝘂",v:"𝘃",w:"𝘄",x:"𝘅",y:"𝘆",z:"𝘇",
            A:"𝗔",B:"𝗕",C:"𝗖",D:"𝗗",E:"𝗘",F:"𝗙",G:"𝗚",H:"𝗛",I:"𝗜",J:"𝗝",
            K:"𝗞",L:"𝗟",M:"𝗠",N:"𝗡",O:"𝗢",P:"𝗣",Q:"𝗤",R:"𝗥",S:"𝗦",T:"𝗧",
            U:"𝗨",V:"𝗩",W:"𝗪",X:"𝗫",Y:"𝗬",Z:"𝗭"
        };
        return [...text].map(c => map[c] || c).join("");
    },

    // Date & Time (Sri Lanka timezone)
    getTime() {
        return new Date().toLocaleTimeString("en-US", {
            timeZone: "Asia/Colombo",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    },

    getDate() {
        return new Date().toLocaleDateString("en-GB", {
            timeZone: "Asia/Colombo",
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    },

    // 🌟 Welcome Message
    buildWelcome({ userName, userNumber, uptime, prefix = "." }) {
        const time = this.getTime();
        const date = this.getDate();

        return (
`╭───〔 𝗫𝗠𝗗_𝗔𝗗𝗛𝗜 〕───╮
│
│ 👋 𝗛𝗲𝗹𝗹𝗼, ${userName}
│ 🕐 𝗧𝗶𝗺𝗲 : ${time}
│ 📅 𝗗𝗮𝘁𝗲 : ${date}
│ 👤 𝗨𝘀𝗲𝗿 : ${userNumber}
│ ⚡ 𝗩𝗲𝗿𝘀𝗶𝗼𝗻 : ${this.version}
│ ⏳ 𝗥𝘂𝗻𝘁𝗶𝗺𝗲 : ${uptime}
│ ✨ 𝗦𝗧𝗔𝗧𝗨𝗦 : online
╰─────────────────╯

*𝖧𝖨 බං . මම තමා 𝖷𝖬𝖣 𝖠𝖣𝖧𝖨 𝖬𝖨𝖭𝖨 𝖡𝖮𝖳 . 𝖡𝖮𝖳 𝖥𝖴𝖫𝖫 𝖠𝖢𝖳𝖨𝖵𝖠𝖳𝖤 වෙන්න 10 𝗆𝗂𝗇𝗂𝗎𝗍𝗌 වගේ යන්න පුලුවන් , එතකං ටිකක් ඉදපං🙃*

╭───〔 𝗕𝗔𝗦𝗜𝗖 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦〕───╮
│
│ ▸ ${prefix}menu
│ ▸ ${prefix}setting
│ ▸ ${prefix}allcmds
│
╰─────────────────╯

> 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐏𝐇𝐈𝐂𝐘𝐗 𝐍𝐄𝐓
> 𝒉𝒕𝒕𝒑𝒔://𝒙𝒎𝒅-𝒂𝒅𝒉𝒊.𝒔𝒊𝒕𝒆`
        );
    },

    // 🌟 Interactive Buttons (3)
    buildWelcomeButtons() {
        return {
            text: "",
            footer: "𝗫𝗠𝗗 𝗔𝗗𝗛𝗜 • 𝗠𝗜𝗡𝗜 𝗕𝗢𝗧",
            buttons: [
                {
                    buttonId: "btn_menu",
                    buttonText: { displayText: "📋 ᴍᴇɴᴜ" },
                    type: 1
                },
                {
                    buttonId: "btn_setting",
                    buttonText: { displayText: "⚙️ ꜱᴇᴛᴛɪɴɢ" },
                    type: 1
                },
                {
                    buttonId: "btn_allcmds",
                    buttonText: { displayText: "📜 ᴀʟʟ ᴄᴏᴍᴍᴀɴᴅꜱ" },
                    type: 1
                }
            ],
            headerType: 1
        };
    }
};