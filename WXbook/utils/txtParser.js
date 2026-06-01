function readTxtFile(fp) {
  if (!fp) throw new Error("no file path");
  var fs = wx.getFileSystemManager();
  var buf;
  try { buf = fs.readFileSync(fp); }
  catch(e) { try { return fs.readFileSync(fp, "utf-8"); } catch(e2) { throw e; } }
  var arr = new Uint8Array(buf);
  var off = 0;
  if (arr[0]===0xEF&&arr[1]===0xBB&&arr[2]===0xBF) off=3;
  else if (arr[0]===0xFF&&arr[1]===0xFE) return new TextDecoder("utf-16le").decode(buf.slice(2));
  else if (arr[0]===0xFE&&arr[1]===0xFF) return new TextDecoder("utf-16be").decode(buf.slice(2));
  var b2 = off>0 ? buf.slice(off) : buf;
  var u8;
  try { u8 = new TextDecoder("utf-8",{fatal:false}).decode(b2); }
  catch(e) { u8 = new TextDecoder("utf-8").decode(b2); }
  var rc=0, cl=Math.min(u8.length,800);
  for (var i=0;i<cl;i++) { if (u8.charCodeAt(i)===0xFFFD) rc++; }
  if (rc>cl*0.02&&rc>3) { try { return new TextDecoder("gbk").decode(b2); } catch(e) {} }
  return u8;
}

var CP = [/^第[一二三四五六七八九十百千0-9]+[章节回卷部集]/,/^Chapter +[0-9]+/i,/^[0-9]+[.、]/,/^序[章节言]/,/^楔子/,/^引子/,/^尾声/,/^前言/,/^后记/,/^番外/,/^契子/,/^终章/,/^外传/,/^附录/];

var IND = String.fromCharCode(0x3000, 0x3000);

function parseTxt(text,title) {
  var ls=text.split(/\r?\n/),chs=[],cur={title:'开始',content:[]},prevEmpty=false;
  for (var i=0;i<ls.length;i++) {
    var l=ls[i],t=l.trim();
    if (!t) { prevEmpty=true; continue; }
    var isCh=false; for (var p=0;p<CP.length;p++) { if(CP[p].test(t)){isCh=true;break;} }
    if (isCh&&cur.content.length>0) { chs.push({title:cur.title,content:cur.content.join('\n')}); cur={title:t,content:[]}; prevEmpty=false; continue; }
    if (prevEmpty || cur.content.length===0) {
      cur.content.push(IND + l.trimStart());
    } else {
      cur.content.push(l);
    }
    prevEmpty=false;
  }
  if (cur.content.length>0) chs.push({title:cur.title,content:cur.content.join('\n')});

  var bk={id:'bk_'+Date.now()+'_'+Math.random().toString(36).substr(2,6),title:title||'未命名书籍',chapters:chs,totalChars:text.replace(/\s/g,'').length,addTime:Date.now()};
  try { var ab=wx.getStorageSync('all_books')||{}; ab[bk.id]=bk; wx.setStorageSync('all_books',ab); } catch(e) {}
  return bk;
}
function getBook(id) { try { var ab=wx.getStorageSync('all_books')||{}; return ab[id]||null; } catch(e) { return null; } }
function removeBookData(id) {
  try { var ab=wx.getStorageSync('all_books')||{}; delete ab[id]; wx.setStorageSync('all_books',ab); } catch(e) {}
  try { var pr=wx.getStorageSync('progress')||{}; delete pr[id]; wx.setStorageSync('progress',pr); } catch(e) {}
}
function paginateChapter(ct,fs,w,h,lh) {
  var cpl=Math.floor(w/fs); if(cpl<2)cpl=2; var lpp=Math.floor(h/(fs*lh)); if(lpp<1)lpp=1;
  var ps=ct.split('\n'),pgs=[],cp=[],cl=0;
  for (var pi=0;pi<ps.length;pi++) { var pl=_w(ps[pi],cpl);
    for (var li=0;li<pl.length;li++) { if(cl>=lpp){pgs.push(cp.join('\n'));cp=[];cl=0;} cp.push(pl[li]);cl++; }
    if(cl>0&&cl<lpp){cp.push('');cl++;}
  }
  if(cp.length>0)pgs.push(cp.join('\n')); return pgs.length>0?pgs:[' '];
}
function _w(tx,cpl) { if(!tx)return[''];var r=[],c='';
  for(var i=0;i<tx.length;i++){var ch=tx[i];if(ch==='\n'){if(c)r.push(c);c='';continue;}if(ch==='\r')continue;c+=ch;if(c.length>=cpl){r.push(c);c='';}}
  if(c)r.push(c);if(r.length===0)r.push('');return r;
}
module.exports={readTxtFile:readTxtFile,parseTxt:parseTxt,getBook:getBook,removeBookData:removeBookData,paginateChapter:paginateChapter};
