/* Legacy music compatibility layer for Python Compiler. */
(function (global) {
  "use strict";
  var initialized = false;
  function init(context) {
    if (initialized) return;
    context = context || {};
    var toast = typeof context.toast === "function" ? context.toast : function () {};
    if (!document.getElementById("code")) return;
    initialized = true;
            document.getElementById("singBtn").addEventListener("click", function () {
              var text = document.getElementById("code").value.trim();
              if (!text) { toast("先输入歌词"); return; }
              var lines = text.split("\n").filter(function(l){return l.trim();});
              var styles=[{n:"清亮女声",pitch:1.6,rate:1.0,base:1.4,wave:"sine"},{n:"低沉男声",pitch:0.6,rate:0.85,base:0.7,wave:"triangle"},{n:"童声",pitch:1.9,rate:1.1,base:1.7,wave:"sine"},{n:"戏腔",pitch:1.4,rate:0.75,base:1.2,wave:"sawtooth"},{n:"民谣",pitch:1.0,rate:0.95,base:1.0,wave:"triangle"},{n:"摇滚",pitch:0.9,rate:1.15,base:0.9,wave:"square"}];
              var st=styles[Math.floor(Math.random()*styles.length)];
              document.getElementById("styleInfo").textContent="本次唱腔："+st.n+"（每次随机不同）";
              window.__lastStyle=st.n;
              var scale=[262,294,330,349,392,440,494,523].map(function(f){return f*st.base;});
              if (!window.__audioCtx) window.__audioCtx = new (window.AudioContext||window.webkitAudioContext)();
              var ctx=window.__audioCtx, t=ctx.currentTime+0.1;
              lines.forEach(function(line){
                try{ var u=new SpeechSynthesisUtterance(line); u.lang="zh-CN"; u.rate=st.rate; u.pitch=st.pitch; speechSynthesis.speak(u);}catch(e){}
                for (var i=0;i<line.length;i++){
                  var o=ctx.createOscillator(), g=ctx.createGain();
                  o.frequency.value=scale[(line.charCodeAt(i)+i)%scale.length]; o.type=st.wave;
                  g.gain.setValueAtTime(0.18,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.35);
                  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+0.35); t+=0.38;
                }
                t+=0.4;
              });
              toast("正在唱…");
            });
            document.getElementById("saveSongBtn").addEventListener("click", function () {
              var text=document.getElementById("code").value.trim();
              if(!text){toast("先输入歌词");return;}
              var data="歌词:\n"+text+"\n\n唱腔: "+(window.__lastStyle||"未唱")+"\n保存时间: "+new Date().toLocaleString();
              try{localStorage.setItem("savedSong",data);}catch(e){}
              var a=document.createElement("a");
              a.href=URL.createObjectURL(new Blob([data],{type:"text/plain;charset=utf-8"}));
              a.download="我的歌曲.txt"; a.click();
              toast("已保存");
            });
            document.getElementById("genSongBtn").addEventListener("click", function () {
              var kw=(document.getElementById("code").value.trim().split("\n")[0].trim()||"冬天").slice(0,6);
              var open=["清晨的风吹过","夜里的灯照着","远方的云飘过","河边的水流过","窗外的雨打湿了","街角的灯亮起了","山那边的雾漫过","老屋的门吱呀响"];
              var mid=["心里装着","梦里藏着","歌里唱着","路上想着","口袋里揣着","照片里留着","风里带着","眼里望着"];
              var end=["日子一天天好起来","明天会更亮堂","一步一步往前走","笑容挂在脸上","总会等到花开","心里的话说给风听","回家路不远了","心里有了光"];
              function pick(a){return a[Math.floor(Math.random()*a.length)];}
              var lines=[pick(open)+kw, pick(mid)+kw+"的模样", kw+"的故事还在继续", pick(end)];
              document.getElementById("code").value=lines.join("\n");
              toast("创作好了，点唱出来");
            });
    

            document.getElementById("thinkBtn").addEventListener("click", function () {
              var text=document.getElementById("code").value.trim();
              var out=[];
              if(!text){ out.push("框里是空的，我先想想能做什么：写代码点运行，写歌词点唱出来，写个词点创作。"); }
              else if(/^(import|from|print|for|def|if|while)\b/m.test(text)){ out.push("我看出来了：这是 Python 代码。","点「运行」就能执行，报错会翻译成中文。"); }
              else if(text.split("\n").length>=3){ out.push("我看出来了：这是歌词，共 "+text.split("\n").length+" 行。","点「唱出来」配随机唱腔，或点「保存歌曲」。"); }
              else { out.push("我看出来了：这是提示词「"+text+"」。","点「创作」生成歌词和曲调，再点「唱出来」。"); }
              var box=document.getElementById("styleInfo");
              box.textContent="🧠 "+out.join(" ");
              try{var u=new SpeechSynthesisUtterance(out.join(""));u.lang="zh-CN";speechSynthesis.speak(u);}catch(e){}
            });
            document.getElementById("stopBtn").addEventListener("click", function(){
              try{speechSynthesis.cancel();}catch(e){}
              if(window.__audioCtx){window.__audioCtx.close();window.__audioCtx=null;window.__nextTone=0;}
              toast("已停止");
            });
            document.getElementById("imgInput").addEventListener("change", function(ev){
              var file=ev.target.files[0]; if(!file) return;
              var img=new Image();
              img.onload=function(){
                var c=document.createElement("canvas"); c.width=32; c.height=32;
                var ctx=c.getContext("2d"); ctx.drawImage(img,0,0,32,32);
                var d=ctx.getImageData(0,0,32,32).data, r=0,g=0,b=0,bright=0;
                for(var i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];bright+=(d[i]+d[i+1]+d[i+2])/3;}
                var n=d.length/4; r/=n;g/=n;b/=n;bright/=n;
                var mood = bright>170?"明亮温暖":bright>90?"安静柔和":"夜色深沉";
                var color = r>g&&r>b?"晚霞的红":g>b?"田野的绿":"天空的蓝";
                var lines=["照片里是"+color+"的"+mood,"我把这一刻唱成歌","心里的话说给风听","日子会一天天亮堂"];
                document.getElementById("code").value=lines.join("\n");
                document.getElementById("styleInfo").textContent="🖼 正在识别图片内容…";
                function loadScript(src){return new Promise(function(res,rej){var sc=document.createElement("script");sc.src=src;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc);});}
                loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js")
                .then(function(){return loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.0/dist/mobilenet.min.js");})
                .then(function(){return mobilenet.load();})
                .then(function(model){return model.classify(img);})
                .then(function(pred){
                  var name=pred&&pred[0]?pred[0].className.split(",")[0]:"风景";
                  var lines2=["照片里有"+name,"是"+color+"的"+mood,"我把这一刻唱成歌","眼里的光不会熄灭"];
                  document.getElementById("code").value=lines2.join("\n");
                  document.getElementById("styleInfo").textContent="🖼 识别到："+name+"，歌词已更新，点唱出来";
                }).catch(function(){ document.getElementById("styleInfo").textContent="🖼 识别失败，已用颜色歌词"; });
                document.getElementById("code").value=lines.join("\n");
                document.getElementById("styleInfo").textContent="🖼 已根据图片生成歌词，点唱出来";
                toast("图片歌词生成好了");
              };
              img.src=URL.createObjectURL(file);
            });
    

            document.getElementById("exportBtn").addEventListener("click", function(){
              var text=document.getElementById("code").value.trim();
              if(!text){toast("先写歌词");return;}
              var lines=text.split("\n").filter(function(l){return l.trim();});
              var sr=44100, dur=lines.length*2.2+0.5, len=Math.floor(sr*dur);
              var buf=new Float32Array(len), scale=[262,294,330,349,392,440,494,523];
              lines.forEach(function(line,li){
                for(var i=0;i<line.length;i++){
                  var f=scale[(line.charCodeAt(i)+i)%scale.length];
                  var start=Math.floor((li*2.2+i*0.38)*sr);
                  for(var j=0;j<sr*0.35&&start+j<len;j++){
                    buf[start+j]+=Math.sin(2*Math.PI*f*j/sr)*0.25*Math.exp(-j/(sr*0.25));
                  }
                }
              });
              var wav=new DataView(new ArrayBuffer(44+len*2));
              function ws(o,str){for(var i=0;i<str.length;i++)wav.setUint8(o+i,str.charCodeAt(i));}
              ws(0,"RIFF");wav.setUint32(4,36+len*2,true);ws(8,"WAVEfmt ");wav.setUint32(16,16,true);
              wav.setUint16(20,1,true);wav.setUint16(22,1,true);wav.setUint32(24,sr,true);
              wav.setUint32(28,sr*2,true);wav.setUint16(32,2,true);wav.setUint16(34,16,true);
              ws(36,"data");wav.setUint32(40,len*2,true);
              for(var k=0;k<len;k++){var v=Math.max(-1,Math.min(1,buf[k]));wav.setInt16(44+k*2,v*32767,true);}
              var a=document.createElement("a");
              a.href=URL.createObjectURL(new Blob([wav.buffer],{type:"audio/wav"}));
              a.download="我的歌曲.wav";a.click();
              toast("歌曲已导出");
            });
            var recorder=null, chunks=[];
            document.getElementById("recBtn").addEventListener("click", function(){
              var btn=this;
              if(recorder && recorder.state==="recording"){ recorder.stop(); btn.textContent="🎙 录我的声音"; return; }
              navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
                chunks=[]; recorder=new MediaRecorder(stream);
                recorder.ondataavailable=function(e){chunks.push(e.data);};
                recorder.onstop=function(){
                  stream.getTracks().forEach(function(t){t.stop();});
                  var blob=new Blob(chunks,{type:recorder.mimeType}); window.__myVoice=blob;
                  var a=document.createElement("a");
                  a.href=URL.createObjectURL(blob); a.download="我的声音.webm"; a.click();
                  toast("录音已保存");
                };
                recorder.start(); btn.textContent="⏹ 停止录音";
                toast("正在录，再点一次停止");
              }).catch(function(){ toast("麦克风权限被拒绝"); });
            });
            document.getElementById("myVoiceBtn").addEventListener("click", function(){
              if(!window.__myVoice){toast("先录一段你的声音（唱一个长音）");return;}
              var text=document.getElementById("code").value.trim();
              if(!text){toast("先写歌词");return;}
              var lines=text.split("\n").filter(function(l){return l.trim();});
              if(!window.__audioCtx) window.__audioCtx=new (window.AudioContext||window.webkitAudioContext)();
              var ctx=window.__audioCtx;
              window.__myVoice.arrayBuffer().then(function(ab){return ctx.decodeAudioData(ab);}).then(function(buffer){
                var scale=[262,294,330,349,392,440,494,523], t=ctx.currentTime+0.1;
                lines.forEach(function(line){
                  try{var u=new SpeechSynthesisUtterance(line);u.lang="zh-CN";speechSynthesis.speak(u);}catch(e){}
                  for(var i=0;i<line.length;i++){
                    var src=ctx.createBufferSource(); src.buffer=buffer;
                    src.playbackRate.value=scale[(line.charCodeAt(i)+i)%scale.length]/262;
                    var g=ctx.createGain(); g.gain.setValueAtTime(0.6,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.4);
                    src.connect(g); g.connect(ctx.destination); src.start(t,0,0.45); t+=0.42;
                  }
                  t+=0.4;
                });
                toast("用你的音色唱…");
              }).catch(function(){toast("录音解码失败，重录试试");});
            });
    
  }
  global.PythonCompilerLegacyMusic = { init: init };
})(window);
