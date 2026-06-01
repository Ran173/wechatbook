var BOOKSHELF_KEY = 'bookshelf';
function getBooks() { try { return wx.getStorageSync(BOOKSHELF_KEY) || []; } catch (e) { return []; } }
function saveBooks(books) { try { wx.setStorageSync(BOOKSHELF_KEY, books); } catch (e) {} }
function getProgress(bookId) {
  try { var all = wx.getStorageSync('progress') || {}; return all[bookId] || { chapter: 0, offset: 0, scrollTop: 0 }; }
  catch (e) { return { chapter: 0, offset: 0, scrollTop: 0 }; }
}
function saveProgress(bookId, p) {
  try { var all = wx.getStorageSync('progress') || {}; all[bookId] = p; wx.setStorageSync('progress', all); } catch (e) {}
}
function addBook(book) {
  var books = getBooks();
  for (var i = 0; i < books.length; i++) { if (books[i].id === book.id) return books; }
  books.unshift(book); saveBooks(books); return books;
}
function removeBook(bookId) {
  var books = getBooks(), n = [];
  for (var i = 0; i < books.length; i++) { if (books[i].id !== bookId) n.push(books[i]); }
  saveBooks(n);
  try { var ab = wx.getStorageSync('all_books') || {}; delete ab[bookId]; wx.setStorageSync('all_books', ab); } catch (e) {}
  try { var pr = wx.getStorageSync('progress') || {}; delete pr[bookId]; wx.setStorageSync('progress', pr); } catch (e) {}
  return n;
}
function searchBooks(kw) {
  var books = getBooks(); if (!kw) return books;
  var r = []; for (var i = 0; i < books.length; i++) { if (books[i].title.indexOf(kw) !== -1) r.push(books[i]); }
  return r;
}
module.exports = { getBooks: getBooks, saveBooks: saveBooks, getProgress: getProgress, saveProgress: saveProgress, addBook: addBook, removeBook: removeBook, searchBooks: searchBooks };