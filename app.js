/*=============================================
Tianhai Information Technology 2013-2018
-----------------------------------------------
Tianhai Information Technology
	http://tianhai.info/
Soha Jin
	https://sohaj.in/
=============================================*/

require('colors');
var _config=require('./config');
var { Telegraf, Telegram } = require('telegraf');
var fs=require('fs'),path=require('path');

const bot=new Telegraf(_config.botToken),tg=bot.telegram;

let me;
let commandList={};

tg.getMe().then(function (data){
	me=data;
	console.log(me);

	// 注册所有 command
	fs.readdirSync(path.join(__dirname,"module/command")).forEach(function(file){
		if((file.split('.')[1].toLowerCase())!=='js'){
			return;
		}
		let fun=require("./module/command/"+file);
		let cmd=file.split('.')[0];
		commandList[cmd]=fun;

		let regFunc=function (context){
			context.botBasicInfo=me;
			// Bind context methods to preserve `this` when destructured in handlers
			if (typeof context.reply === 'function') context.reply = context.reply.bind(context);
			if (typeof context.replyWithPhoto === 'function') context.replyWithPhoto = context.replyWithPhoto.bind(context);
			// In Telegraf v4, ensure markdown reply exists; fallback to parse_mode
			if (typeof context.replyWithMarkdown === 'function') {
				context.replyWithMarkdown = context.replyWithMarkdown.bind(context);
			} else {
				context.replyWithMarkdown = (text, extra = {}) => context.reply(text, { parse_mode: 'Markdown', ...extra });
			}
			fun(context);
		};
		bot.command(cmd,regFunc);
	});

	bot.on('inline_query',function ({inlineQuery,answerInlineQuery}){
		// console.log(inlineQuery);
		if(inlineQuery.query.trim().length>0){
			answerInlineQuery([{
				type: 'article',
				id: 'url',
				title: inlineQuery.query,
				description: `发送一个搜索 ${inlineQuery.query} 的链接。`,
				input_message_content: {
					message_text: ` [点击来搜索 ${inlineQuery.query}](https://t.me/${me.username}?start=busdetail-----${inlineQuery.query}) `,
					parse_mode: 'Markdown'
				}
			}]);
		}
	});

	bot.on('chosen_inline_result',function ({chosenInlineResult}){
		console.log(chosenInlineResult);
	})

	bot.start(function (context){
		context.botBasicInfo=me;
		// Bind context methods for start-command flow as well
		if (typeof context.reply === 'function') context.reply = context.reply.bind(context);
		if (typeof context.replyWithPhoto === 'function') context.replyWithPhoto = context.replyWithPhoto.bind(context);
		if (typeof context.replyWithMarkdown === 'function') {
			context.replyWithMarkdown = context.replyWithMarkdown.bind(context);
		} else {
			context.replyWithMarkdown = (text, extra = {}) => context.reply(text, { parse_mode: 'Markdown', ...extra });
		}
		let {message}=context;
		if(message){
			let cmd="";
			message.entities.forEach(function (o){
				if(o.type=='bot_command'){
					cmd=message.text.substr(o.offset+o.length).trim().split('-----');
				}
			});
			if(commandList[cmd[0]]){
				let fakeNews=message;
				fakeNews.text='/'+cmd.join(' ');
				fakeNews.entities=[{
					offset: 0,
					length: 1+cmd[0].length,
					type: 'bot_command'
				}];
				context.message=fakeNews;
				commandList[cmd[0]](context);
			}
		}
	});

	bot.launch();
	console.log('TelegramBot started.');	
}).catch(function (e){
	console.error(e);
});
