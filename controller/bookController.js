const axios = require("axios");
const db = require("../module/db");

// Homepage
exports.homepage = async (req, res) => {
  try {
    const result =  await db.query("SELECT books.*, users.username AS uploader_name FROM books JOIN users ON books.uploaded_by = users.id");
    // const result = await db.query("SELECT * FROM books ORDER BY id ASC");
    res.render("home.ejs", { 
      book: result.rows , 
      user: req.user });

      console.log(result.rows)
  } catch (error) {
    console.error(error);
    res.render("home.ejs", { book: [], error: "Something went wrong." });
  }
};

// Search book
exports.searchBook = async (req, res) => {
  let { title } = req.body;
  title = title.trim();
  console.log("Searching for:", title);

  try {
    const result = await db.query(
      "SELECT * FROM books WHERE title ILIKE '%' || $1 || '%'",
      [title]
    );
    const foundBooks = result.rows;

    if (foundBooks.length === 0) {
      return res.render("found.ejs", { book: [], error: "No books found with that title." });
    }

    console.log("Found books:", foundBooks);
    res.render("found.ejs", { book: foundBooks, error: null });

  } catch (error) {
    console.error("Search error:", error.message);
    res.render("found.ejs", {  error: "Something went wrong while searching." });
  }
};





// View more details of a book
exports.viewMore = async (req, res) => {
  const id = req.params.id;

  try {
    const result = await db.query("SELECT * FROM books WHERE id = $1", [id]);
    const book = result.rows[0];

    if (!book) {
      return res.render("more.ejs", { book: null, error: "Book not found." });
    }

    res.render("more.ejs", { book, error: null });
  } catch (error) {
    console.error("View more error:", error.message);
    res.render("more.ejs", { book: null, error: "Something went wrong." });
  }
};

// Get all books
exports.getAllbooks = async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM books ORDER BY id ASC");
    res.render("index.ejs", { book: result.rows });
  } catch (error) {
    console.error(error);
    res.render("index.ejs", { book: [], error: "Something went wrong." });
  }
};

// Show add new book form
exports.newBook = (req, res) => {
  res.render("new.ejs");
};

// // Add new book
// exports.addBooks = async (req, res) => {
//   const { title, author, isbn, rating, date_read, notes } = req.body;

//   try {
//     const response = await axios.get(
//       `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}`
//     );
//     const results = response.data.docs;

//     if (!results || results.length === 0) {
//       return res.render("new.ejs", { error: "No book found from OpenLibrary." });
//     }

//     const book = results[0];

//     // Try to fetch description
//     let description = null;
//     if (book.key) {
//       try {
//         const detailRes = await axios.get(`https://openlibrary.org${book.key}.json`);
//         description = detailRes.data.description
//           ? (typeof detailRes.data.description === "string"
//               ? detailRes.data.description
//               : detailRes.data.description.value)
//           : null;
//       } catch (err) {
//         console.warn("No description found for this book");
//       }
//     }

//     const apiTitle = (book.title || "").toLowerCase();
//     const apiAuthor = (book.author_name?.[0] || "").toLowerCase();
//     const apiIsbn = (book.isbn?.[0] || "").toLowerCase();

//     const userTitle = (title || "").toLowerCase();
//     const userAuthor = (author || "").toLowerCase();
//     const userIsbn = (isbn || "").toLowerCase();

//     const isExactMatch =
//       apiTitle === userTitle && apiAuthor === userAuthor && apiIsbn === userIsbn;

//     const finalTitle = isExactMatch ? title : book.title || title;
//     const finalAuthor = isExactMatch
//       ? author
//       : book.author_name
//       ? book.author_name[0]
//       : author;
//     const finalIsbn = isExactMatch ? isbn : book.isbn ? book.isbn[0] : isbn;

//     const user_id = req.user.id;  // from passport
//     console.log(user_id)

//     await db.query(
//       `INSERT INTO books (title, author, rating, date_read, notes, isbn, description,  uploaded_by) 
//        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
//       [finalTitle, finalAuthor, rating, date_read, notes, finalIsbn, description, user_id,]
//     );

//     res.redirect("/dashboard");
//   } catch (error) {
//     console.error("Error creating book:", error.message);
//     res.render("new.ejs", { error: "Something went wrong while saving book." });
//   }
// };




// helper: retry logic
async function fetchWithRetry(url, retries = 3, delay = 1000) {
  try {
    return await axios.get(url, { timeout: 5000 });
  } catch (err) {
    if (retries === 0) throw err;
    await new Promise(res => setTimeout(res, delay));
    return fetchWithRetry(url, retries - 1, delay);
  }
}

// Add new book
exports.addBooks = async (req, res) => {
  const { title, author, isbn, rating, date_read, notes } = req.body;

  let matchedBook = null;
  let description = null;
  let coverImage = null;

  try {
    const searchRes = await fetchWithRetry(
      `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}`
    );

    const results = searchRes.data.docs || [];

    // best match: title + author
    matchedBook =
      results.find(b => {
        const t = (b.title || "").toLowerCase();
        const a = (b.author_name?.[0] || "").toLowerCase();
        return t === title.toLowerCase() && a === author.toLowerCase();
      }) || results[0];

    // cover image (preferred: cover_i)
    if (matchedBook?.cover_i) {
      coverImage = `https://covers.openlibrary.org/b/id/${matchedBook.cover_i}-L.jpg`;
    }

    // description
    if (matchedBook?.key) {
      try {
        const detailRes = await fetchWithRetry(
          `https://openlibrary.org${matchedBook.key}.json`
        );

        const desc = detailRes.data.description;
        description =
          typeof desc === "string"
            ? desc
            : desc?.value || null;
      } catch {
        console.warn("Description unavailable");
      }
    }
  } catch (err) {
    console.warn("OpenLibrary unavailable, saving manual data");
  }

  // prefer ISBN-13
  const apiIsbn13 = matchedBook?.isbn?.find(i => i.length === 13);

  const finalTitle = matchedBook?.title || title;
  const finalAuthor = matchedBook?.author_name?.[0] || author;
  const finalIsbn = apiIsbn13 || isbn || null;

  const user_id = req.user.id;

  try {
    await db.query(
      `INSERT INTO books 
       (title, author, rating, date_read, notes, isbn, description, cover_image, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        finalTitle,
        finalAuthor,
        rating,
        date_read,
        notes,
        finalIsbn,
        description,
        coverImage,
        user_id,
      ]
    );

    res.redirect("/dashboard");
  } catch (dbErr) {
    console.error("DB error:", dbErr.message);
    res.render("new.ejs", { error: "Failed to save book." });
  }
};


// // grt my books
// exports.getmyBook = async (req, res) => {
//   res.render("index.ejs")
// }


// my Books
exports.myBooks = async (req, res) => {
  const id = req.user.id
  // const id  = req.body.id
  try {
    const resul = await db.query("SELECT COUNT(*) FROM books WHERE uploaded_by = $1", [id]);
    const bookCount = resul.rows[0].count;

    const result = await db.query("SELECT * FROM books WHERE uploaded_by = $1", [id]);
     const books = result.rows;
    console.log(books + "as how na")
    res.render("index.ejs", {
      books: books,
      bookCount
    })
  } catch (error) {
    console.error(error);
    res.render("index.ejs", { books: [], error: "Something went wrong." });    
  }
}


// Edit form
exports.geteditBooks = async (req, res) => {
  const id = req.params.id;
  try {
    const result = await db.query("SELECT * FROM books WHERE id = $1", [id]);
    const book = result.rows[0];
    if (!book) {
      return res.render("index.ejs", { book: [], error: "Book not found." });
    }
    res.render("update.ejs", { book: book });
  } catch (error) {
    console.error(error);
    res.render("index.ejs", { book: [], error: "Something went wrong." });
  }
};

// Update book
exports.updateBook = async (req, res) => {
  const { title, author, rating, date_read, notes, isbn, id } = req.body;
  try {
    await db.query(
      `UPDATE books 
       SET title=$1, author=$2, rating=$3, date_read=$4, notes=$5, isbn=$6 
       WHERE id=$7`,
      [title, author, rating, date_read, notes, isbn, id]
    );
    res.redirect("/dashboard");
  } catch (error) {
    console.error(error);
    res.render("update.ejs", { error: "Failed to update book" });
  }
};

// Delete book
exports.deleteBooks = async (req, res) => {
  try {
    const { id } = req.body;
    await db.query("DELETE FROM books WHERE id = $1", [id]);
    res.redirect("/dashboard");
  } catch (error) {
    console.error(error);
    res.status(500).send("Error deleting book");
  }
};