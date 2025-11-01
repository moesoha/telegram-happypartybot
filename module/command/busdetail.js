/*=============================================
Tianhai Information Technology 2013-2018
-----------------------------------------------
Tianhai Information Technology
	http://tianhai.info/
Soha Jin
	https://sohaj.in/
=============================================*/

const magnetUri=require('magnet-uri');
let javbus=require('../javbus');
const 调度台=require('../javbus/request');

let returnYMD=function (date){
	return `${date.getFullYear()}-${date.getMonth().toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')}`;
};

module.exports=async function ({message,reply,replyWithMarkdown,replyWithPhoto}){
	/*
		Return Message
		------------------------
		![](scheme://domain.tld/path/to/image.ext)
		------------------------
		bango  _series_
		*title*
		由release.releaser于release.date发行，制作商是release.producer

		标签: 1,2,3

		*name* _size_
		date
		`hash`
	*/
	let args=message.text.split(' ');
	if(args.length<2){
		replyWithMarkdown('请使用 `/busdetail 车次号` 查询。');
		return;
	}
	reply('中央正在检索数据……');
	try{
		let info=await javbus.getInfo(args[1]);
		if(!info){
			reply('并没找到这个车次，可能哪里出了偏差。');
			return;
		}
		let maglnk=await javbus.getMagnetLink(info.magnetRequestUrl);
		let magnetHashSection="";
		if(maglnk){
			if(maglnk.length>0){
				maglnk.forEach(function (o){
					magnetHashSection+=`*${o.name}*  _${o.size}_ \r\n`;
					magnetHashSection+=`${o.date} \r\n`;
					magnetHashSection+=`\`${(magnetUri.decode(o.url)).infoHash}\` \r\n`;
					magnetHashSection+='------------------------ \r\n';
				});
			}else{
				magnetHashSection="很可惜，现在似乎还没有可以发车的车架号。";
			}
		}
		let replyContent="";
		replyContent+=`${info.bango} ${info.series?`_${info.series}_`:''} 系列 \r\n`;
		replyContent+=`*${info.title}* \r\n`;
		replyContent+=`${info.release.releaser?'由'+info.release.releaser:''}于${returnYMD(info.release.date)}发行${info.release.producer?'，制作商是'+info.release.producer:''} \r\n`;
		replyContent+='======================== \r\n';
		replyContent+=`标签: ${info.tag.join(', ')} \r\n`;
		replyContent+='======================== \r\n';
		replyContent+=magnetHashSection;
		
        // 尝试以文件上传方式发送图片，避免 Telegram 服务器直连失败
        try {
            if (info.cover) {
                // 详情页 URL 作为 Referer，这样更贴近正常浏览器行为
                const detailUrl = `${调度台.baseUrl}/${info.bango || args[1]}`;

                const commonHeaders = {
                    Referer: detailUrl,
                    Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
                };

                let requestOptions;
                const cover = info.cover;
                if (cover.startsWith('http')) {
                    if (cover.startsWith(调度台.baseUrl)) {
                        // 同域的绝对地址：改为相对路径以兼容默认 baseUrl
                        const rel = cover.slice(调度台.baseUrl.length);
                        requestOptions = { uri: rel, method: 'GET', encoding: null, headers: commonHeaders };
                    } else {
                        // 跨域的绝对地址：直接使用 url，并显式取消 baseUrl 影响
                        requestOptions = { url: cover, method: 'GET', encoding: null, headers: commonHeaders, baseUrl: undefined };
                    }
                } else {
                    // 已是相对路径
                    requestOptions = { uri: cover, method: 'GET', encoding: null, headers: commonHeaders };
                }

                const resp = await 调度台(requestOptions);
                const buffer = resp.body;
                if (buffer && Buffer.isBuffer(buffer)) {
                    await replyWithPhoto({ source: buffer });
                } else {
                    throw new Error('封面响应内容不是二进制图片');
                }
            } else {
                reply('⚠️ 封面图片暂时无法显示');
            }
        } catch (photoError) {
            console.warn('发送图片失败:', photoError.statusCode || photoError.message);
            reply('⚠️ 封面图片发送失败，但信息如下：');
        }
		
		replyWithMarkdown(replyContent);
	}catch(锅){
		reply('出锅了! 请联系开发者orz');
		console.error(锅);
	}
};
