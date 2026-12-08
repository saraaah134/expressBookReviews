const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();

let users = [];

const isValid = (username) => {
  return users.some((user) => user.username === username);
};

const authenticatedUser = (username, password) => {
  return users.some((user) => user.username === username && user.password === password);
};

// Helper to get current logged-in username from session or decoded JWT
const getLoggedInUser = (req) => {
  if (req.session && req.session.authorization && req.session.authorization.username) {
    return req.session.authorization.username;
  }
  if (req.user && req.user.username) {
    return req.user.username;
  }
  if (req.user && typeof req.user === 'string') {
    return req.user;
  }
  return null;
};

// Question 8: Only registered users can login
regd_users.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: "Invalid Login. Check username and password" });
  }

  const accessToken = jwt.sign(
    { data: password, username: username },
    "access",
    { expiresIn: 60 * 60 }
  );

  if (req.session) {
    req.session.authorization = {
      accessToken,
      username
    };
  }

  return res.status(200).json({ message: "User successfully logged in", accessToken });
});

// Question 9: Add or modify a book review
regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const reviewText = req.query.review || (req.body && req.body.review);
  const username = getLoggedInUser(req);

  if (!username) {
    return res.status(401).json({ message: "User not authenticated" });
  }

  if (!books[isbn]) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }

  if (!reviewText) {
    return res.status(400).json({ message: "Review content is required" });
  }

  if (!books[isbn].reviews) {
    books[isbn].reviews = {};
  }

  books[isbn].reviews[username] = reviewText;

  return res.status(200).json({
    message: `Review for ISBN ${isbn} successfully added/updated by ${username}`,
    reviews: books[isbn].reviews
  });
});

// Question 10: Delete a book review
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const username = getLoggedInUser(req);

  if (!username) {
    return res.status(401).json({ message: "User not authenticated" });
  }

  if (!books[isbn]) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }

  if (!books[isbn].reviews || !books[isbn].reviews[username]) {
    return res.status(404).json({ message: `No review found for user ${username} on ISBN ${isbn}` });
  }

  delete books[isbn].reviews[username];

  return res.status(200).json({
    message: `Review for ISBN ${isbn} posted by ${username} deleted successfully`,
    reviews: books[isbn].reviews
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
