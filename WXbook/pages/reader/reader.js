Page({
  data: { bookId:'',book:{title:'',chapters:[]},chapters:[],currentChapter:0,fontSize:18,lineHeight:1.8,bgColor:'#f5f0e8',pageMode:'scroll',showSettings:false,showToc:false,scrollTop:0,currentPage:0,totalPages:1,currentPageText:'',pagedCache:{},progressPct:0 },
  _sy:0,_sx:0,_st:0,_chOffsets:null,

  onLoad: function(o) { if(!o.id){wx.navigateBack();return;} this.setData({bookId:o.id});
    var s=wx.getStorageSync('readerSettings'); if(s)this.setData({fontSize:s.fontSize||18,lineHeight:s.lineHeight||1.8,bgColor:s.bgColor||'#f5f0e8',pageMode:s.pageMode||'scroll'}); },

  onShow: function() {
    var tp=require('../../utils/txtParser'),bk=tp.getBook(this.data.bookId);
    if(!bk){wx.showToast({title:'加载失败',icon:'none'});wx.navigateBack();return;}
    var pg=require('../../utils/storage').getProgress(this.data.bookId);
    wx.setNavigationBarTitle({title:bk.title});
    this.setData({book:bk,chapters:bk.chapters});
    if(this.data.pageMode==='paged') {
      this.setData({currentChapter:pg.chapter||0,currentPage:pg.page||0},function(){this._paginate();this._updatePct();}.bind(this));
    } else {
      this._calcChOffsets();
      var ch=pg.chapter||0, st=0;
      if(this._chOffsets&&ch<this._chOffsets.length){
        st = this._chOffsets[ch] + (pg.scrollTop||0);
      }
      this.setData({currentChapter:ch,scrollTop:st},this._updatePct.bind(this));
    }
  },

  /* === 章节偏移计算（滚动模式定位用） === */
  _calcChOffsets: function() {
    var chs=this.data.chapters; if(!chs.length)return;
    var arr=[0],total=0;
    var lh=this.data.fontSize*this.data.lineHeight;
    for(var i=0;i<chs.length;i++){
      var lines = chs[i].content.split('\n').length + 1;
      /* 标题高度 + 文字行高 + 分隔区 */
      total += 54 + lines * lh;
      arr.push(total);
    }
    this._chOffsets=arr;
  },

  /* === 进度 === */
  _updatePct: function() {
    var chs=this.data.chapters.length; if(!chs)return;
    var chPct=0;
    if(this.data.pageMode==='paged'&&this.data.totalPages>1) chPct=this.data.currentPage/(this.data.totalPages-1);
    this.setData({progressPct:Math.min(100,Math.max(0,Math.round(((this.data.currentChapter+chPct)/chs)*100)))});
  },

  onScroll: function(e) {
    this._sy=e.detail.scrollTop;
    this._detectChapter();
    this._updatePct();
  },

  _detectChapter: function() {
    if(!this._chOffsets)return;
    var sy=this._sy,ch=0;
    for(var i=1;i<this._chOffsets.length;i++){
      if(sy < this._chOffsets[i]){ch=i-1;break;}
    }
    if(ch !== this.data.currentChapter){
      /* 静默更新，不触发重绘 */
      this.data.currentChapter = ch;
    }
  },

  /* === 滚动模式触控 === */
  onTouchStart: function(e) { this._sx=e.touches[0].clientX; this._st=Date.now(); },
  onScrollTouchEnd: function(e) {
    var dx=Math.abs(e.changedTouches[0].clientX-this._sx);
    var dt=Date.now()-this._st;
    if(dx<15&&dt<300){
      var x=e.changedTouches[0].clientX,w=wx.getSystemInfoSync().windowWidth;
      if(x>w*0.3&&x<w*0.7) this.toggleSettings();
    }
  },

  /* === 目录跳转 === */
  toggleToc: function() { this.setData({showToc:!this.data.showToc}); },
  openTocFromSettings: function() { this.setData({showSettings:false,showToc:true}); },
  jumpChapter: function(e) {
    var idx=e.currentTarget.dataset.idx;
    this.setData({showToc:false});
    if(this.data.pageMode==='paged'){
      this.setData({currentChapter:idx,currentPage:0},function(){this._paginate();this._updatePct();}.bind(this));
    } else {
      var st=0;
      if(this._chOffsets&&idx<this._chOffsets.length) st=this._chOffsets[idx];
      this.setData({currentChapter:idx,scrollTop:st},this._updatePct.bind(this));
    }
    this._save();
  },

  /* === 翻页模式分页 === */
  _paginate: function() {
    var ch=this.data.chapters[this.data.currentChapter]; if(!ch)return;
    var s=wx.getSystemInfoSync(),ratio=s.windowWidth/750;
    var tw=s.windowWidth-80*ratio,th=s.windowHeight-220*ratio;
    if(tw<60)tw=260; if(th<200)th=300;
    var pgs=require('../../utils/txtParser').paginateChapter(ch.content,this.data.fontSize,tw,th,this.data.lineHeight);
    var k=this.data.currentChapter+'_'+this.data.fontSize+'_'+this.data.lineHeight; this.data.pagedCache[k]=pgs;
    var cp=Math.min(this.data.currentPage,pgs.length-1);
    this.setData({totalPages:pgs.length,currentPage:cp,currentPageText:pgs[cp]||''});
  },
  _gps: function() { var k=this.data.currentChapter+'_'+this.data.fontSize+'_'+this.data.lineHeight; return this.data.pagedCache[k]||[]; },

  prevPage: function() {
    if(this.data.currentPage>0){var ps=this._gps();this.setData({currentPage:this.data.currentPage-1,currentPageText:ps[this.data.currentPage-1]||''});this._sp();this._updatePct();}
    else if(this.data.currentChapter>0){this.setData({currentChapter:this.data.currentChapter-1,currentPage:0},function(){this._paginate();this._sp();this._updatePct();}.bind(this));}
  },
  nextPage: function() {
    if(this.data.currentPage<this.data.totalPages-1){var ps=this._gps();this.setData({currentPage:this.data.currentPage+1,currentPageText:ps[this.data.currentPage+1]||''});this._sp();this._updatePct();}
    else if(this.data.currentChapter<this.data.chapters.length-1){this.setData({currentChapter:this.data.currentChapter+1,currentPage:0},function(){this._paginate();this._sp();this._updatePct();}.bind(this));}
  },

  onTouchEnd: function(e) {
    if(this.data.pageMode!=='paged')return;
    var dx=e.changedTouches[0].clientX-this._sx;
    if(dx<-60)this.nextPage(); else if(dx>60)this.prevPage();
  },

  _sp: function() { require('../../utils/storage').saveProgress(this.data.bookId,{chapter:this.data.currentChapter,page:this.data.currentPage,scrollTop:0}); },
  _save: function() {
    var ch=this.data.currentChapter,off=0;
    if(this.data.pageMode==='scroll'&&this._chOffsets&&ch<this._chOffsets.length){
      off = this._sy - this._chOffsets[ch];
      if(off<0)off=0;
    }
    require('../../utils/storage').saveProgress(this.data.bookId,{chapter:ch,scrollTop:off,page:0});
  },

  /* === 设置 === */
  toggleSettings: function() { this.setData({showSettings:!this.data.showSettings,showToc:false}); },
  increaseFont: function() { this._cf(2); }, decreaseFont: function() { this._cf(-2); },
  _cf: function(d) { var fs=Math.max(12,Math.min(32,this.data.fontSize+d)); this.setData({fontSize:fs}); this._calcChOffsets(); this._ss(); if(this.data.pageMode==='paged')this._paginate(); },
  increaseLineHeight: function() { this._clh(0.2); }, decreaseLineHeight: function() { this._clh(-0.2); },
  _clh: function(d) { var lh=Math.max(1.2,Math.min(2.8,+(this.data.lineHeight+d).toFixed(1))); this.setData({lineHeight:lh}); this._calcChOffsets(); this._ss(); if(this.data.pageMode==='paged')this._paginate(); },
  setScrollMode: function() { this._calcChOffsets(); this.setData({pageMode:'scroll',scrollTop:this._sy||0},this._updatePct.bind(this)); this._ss(); },
  setPagedMode: function() { this.setData({pageMode:'paged',currentPage:0},function(){this._paginate();}.bind(this)); this._ss(); },
  setBg: function(e) { this.setData({bgColor:e.currentTarget.dataset.bg}); this._ss(); },
  _ss: function() { wx.setStorageSync('readerSettings',{fontSize:this.data.fontSize,lineHeight:this.data.lineHeight,bgColor:this.data.bgColor,pageMode:this.data.pageMode}); },

  onUnload: function() { this._save(); }, onHide: function() { this._save(); }
});
