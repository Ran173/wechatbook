Page({
  data: { books: [], filteredBooks: [], keyword: '' },

  onShow: function () {
    var st = require('../../utils/storage');
    var books = st.getBooks(), kw = this.data.keyword || '';
    var enriched = [];
    for (var i = 0; i < books.length; i++) {
      var b = books[i], p = st.getProgress(b.id);
      var pct = b.chapters > 0 ? Math.round(((p.chapter + 1) / b.chapters) * 100) : 0;
      enriched.push({ id: b.id, title: b.title, totalChars: b.totalChars, chapters: b.chapters, addTime: b.addTime, progress: pct });
    }
    this.setData({ books: enriched, filteredBooks: kw ? this._filter(enriched, kw) : enriched });
  },

  _filter: function (books, kw) {
    var r = []; for (var i = 0; i < books.length; i++) { if (books[i].title.indexOf(kw) !== -1) r.push(books[i]); }
    return r;
  },

  onSearch: function (e) {
    var kw = e.detail.value;
    this.setData({ keyword: kw, filteredBooks: kw ? this._filter(this.data.books, kw) : this.data.books });
  },

  chooseFile: function () {
    var that = this;
    wx.chooseMessageFile({
      count: 1, type: 'file', extension: ['txt'],
      success: function (res) {
        var f = res.tempFiles[0];
        var name = (f.name || '').toLowerCase();
        if (!name.endsWith('.txt')) { wx.showToast({ title: '仅支持TXT文件', icon: 'none' }); return; }
        wx.showLoading({ title: '解析中...' });
        try {
          var tp = require('../../utils/txtParser');
          var text = tp.readTxtFile(f.path);
          var title = f.name.replace(/\.txt$/i, '');
          var book = tp.parseTxt(text, title);
          require('../../utils/storage').addBook({ id: book.id, title: book.title, totalChars: book.totalChars, chapters: book.chapters.length, addTime: book.addTime });
          wx.hideLoading();
          that.onShow();
          wx.showToast({ title: '添加成功', icon: 'success' });
        } catch (err) {
          wx.hideLoading();
          console.error('import error:', err);
          wx.showModal({ title: '导入失败', content: '错误: ' + (err.message || err), showCancel: false });
        }
      }
    });
  },

  openBook: function (e) { wx.navigateTo({ url: '/pages/reader/reader?id=' + e.currentTarget.dataset.id }); },
  openHelp: function () { wx.navigateTo({ url: '/pages/help/help' }); },

  showMenu: function (e) {
    var id = e.currentTarget.dataset.id, that = this;
    wx.showActionSheet({
      itemList: ['删除书籍'],
      success: function (r) {
        if (r.tapIndex === 0) {
          wx.showModal({
            title: '确认删除', content: '删除后将清除书籍内容和阅读进度',
            success: function (m) {
              if (m.confirm) {
                require('../../utils/storage').removeBook(id);
                require('../../utils/txtParser').removeBookData(id);
                wx.showToast({ title: '已删除', icon: 'success' });
                that.onShow();
              }
            }
          });
        }
      }
    });
  }
});
