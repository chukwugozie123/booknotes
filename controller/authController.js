


// const passport = require('passport')
// const db = require("../module/db");
// const bcrypt = require('bcrypt');
// const crypto = require("crypto");
// // import db from "../db.js"; // your PostgreSQL client
// // import { sendMail } from "../utils/mailer.js";
// const {sendMail} = require("../utils/mail.js")

// // Show Forgot Password Page
// exports.getForgotPassword = (req, res) => {
//   res.render("forgot-password.ejs", { error: null, success: null });
// };


// // Handle Forgot Password Request
// exports.postForgotPassword = async (req, res) => {
//   const { email } = req.body;

//   try {
//     const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);
//     const user = result.rows[0];

//     if (!user) {
//       return res.render("forgot-password.ejs", { error: "Email not found" });
//     }

//     // Generate token
//     const token = crypto.randomBytes(32).toString("hex");
//     const expiry = new Date(Date.now() + 3600000); // 1 hour

//     await db.query(
//       "UPDATE users SET reset_password_token=$1, reset_password_expires = $2 WHERE id=$3",
//       [token, expiry, user.id]
//     );

//     const resetLink = `${process.env.APP_URL}/reset-password/${token}`;

//     await sendMail(
//       user.email,
//       "Reset your password",
//       `<p>Click <a href="${resetLink}">here</a> to reset your password. Link expires in 1 hour.</p>`
//     );

//     res.render("forgot-password.ejs", { success: "Check your email for reset link" });
//   } catch (err) {
//     console.error(err);
//     res.render("forgot-password.ejs", { error: "Something went wrong" });
//   }
// };

// // Show Reset Password Page
// exports.getResetPassword = async (req, res) => {
//   const { token } = req.params;

//   const result = await db.query("SELECT * FROM users WHERE reset_token=$1 AND reset_token_expiry > NOW()", [token]);
//   const user = result.rows[0];

//   if (!user) {
//     return res.render("reset-password.ejs", { error: "Invalid or expired link", token: null });
//   }

//   res.render("reset-password.ejs", { token });
// };

// // Handle Reset Password
// exports.postResetPassword = async (req, res) => {
//   const { token } = req.params;
//   const { password } = req.body;

//   try {
//     const result = await db.query("SELECT * FROM users WHERE reset_token=$1 AND reset_token_expiry > NOW()", [token]);
//     const user = result.rows[0];

//     if (!user) {
//       return res.render("reset-password.ejs", { error: "Invalid or expired token", token: null });
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);

//     await db.query(
//       "UPDATE users SET password=$1, reset_token=NULL, reset_token_expiry=NULL WHERE id=$2",
//       [hashedPassword, user.id]
//     );

//     res.redirect("/login");
//   } catch (err) {
//     console.error(err);
//     res.render("reset-password.ejs", { error: "Something went wrong", token });
//   }
// };




// const saltRounds = 10;
// // get signup route
// exports.getAuthSignup = async (req, res) => {
//     res.render('signup.ejs');
// }

// // get login route
// exports.getAuthLogin = async (req, res) => {
//     res.render('login.ejs');
// }

// // post signup
// exports.authSignup = async (req, res) => {
//        const { fullname, username, email, password } = req.body;
//     console.log(fullname, username,email, password)
//                 try {
//             const result = await db.query("SELECT * FROM users WHERE email = $1 OR username = $2", [
//                 email, username
//             ]);
    
//             if (result.rows.length > 0) {
//                 res.render("signup.ejs", { error: "User already exists with this email/username." });
//             } else {
//                 // Hashing the password
//                 bcrypt.hash(password, saltRounds, async (err, hash) => {
//                     if (err) {
//                         console.error("Error hashing password:", err);
//                         return res.render("signup.ejs", { error: "An error occurred during signup." });
//                     }
    
//                     try {
//                         const result = await db.query(
//                             "INSERT INTO users (fullname, username, email, hash_password) VALUES ($1, $2, $3, $4) RETURNING *",
//                             [fullname, username, email, hash]
//                         );
//                             // res.redirect("/add")
//                             // Start a new session and save the user data
//                         const user = result.rows[0];
//                         req.login(user, (err) => {
//                           // console.log("success");
//                           if (err) return console.log(err);
                          
//                           res.redirect("/dashboard");
//                         })
//                         req.session.user = user;
//                         console.log(req.user)
//                     } catch (err) {
//                         console.error("Error inserting user:", err);
//                         res.render("signup.ejs", { error: "Something went wrong with the database. Please try again." });
//                     }
//                 });
//             }
//         } catch (err) {
//             console.error("Signup error:", err);
//             res.render("signup.ejs", { error: "Something went wrong." });
//         }
// }


// exports.AuthLogin = passport.authenticate("local", {
//         successRedirect: "/dashboard",
//         failureRedirect: "/login",
//       })

// // exports.forgotPassword = async (req, res) => {
// //     res.render("forgot.ejs");
// // };

// exports.dashboard = async(req, res) => {
//          const userId = req.user.id
//          const users = req.user
//     try {
//         const result = await db.query("SELECT COUNT(*) FROM books WHERE uploaded_by = $1", [userId]);
//            const bookCount = result.rows[0].count;
        
//     res.render("dashboard.ejs", {
//         user: users,
//         bookCount
//     })
//     } catch (error) {
//         console.error(error)
//         res.render("dashboard", {error: "something went wrong"})
//     }
// }

// exports.logout = async (req,res)=> {
//     req.session.destroy(err =>{
//     if (err) {
//       console.log(err);
//       res.redirect("/dashboard")// stay on profile
//     }else{
//        res.redirect("/")
//     }
//   })
// }



































const passport = require('passport');
const db = require("../module/db");
const bcrypt = require('bcrypt');
const crypto = require("crypto");
const { sendMail } = require("../utils/mail.js");

const saltRounds = 10;

/* ---------------- FORGOT PASSWORD FLOW ---------------- */

// Show Forgot Password Page
exports.getForgotPassword = (req, res) => {
  res.render("forgot-password.ejs", { error: null, success: null });
};

// Handle Forgot Password Request
exports.postForgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    // 1. Check if user exists
    const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];

    if (!user) {
      return res.render("forgot-password.ejs", { error: "Email not found", success: null });
    }

    // 2. Generate reset token and expiry time
    const token = crypto.randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 3600000); // 1 hour

    // 3. Save token + expiry in DB
    await db.query(
      "UPDATE users SET reset_password_token=$1, reset_password_expires=$2 WHERE id=$3",
      [token, expiry, user.id]
    );

    // 4. Create reset link
    const resetLink = `${process.env.APP_URL}/reset-password/${token}`;

    // 5. Send reset email
    await sendMail(
      user.email,
      "Reset your password",
      `<p>Click <a href="${resetLink}">here</a> to reset your password. Link expires in 1 hour.</p>`
    );

    // 6. Render success
    res.render("forgot-password.ejs", { error: null, success: "Check your email for reset link" });
  } catch (err) {
    console.error(err);
    res.render("forgot-password.ejs", { error: "Something went wrong", success: null });
  }
};

// Show Reset Password Page
exports.getResetPassword = async (req, res) => {
  const { token } = req.params;

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE reset_password_token=$1 AND reset_password_expires > NOW()",
      [token]
    );
    const user = result.rows[0];

    if (!user) {
      return res.render("reset-password.ejs", { error: "Invalid or expired link", token: null });
    }

    res.render("reset-password.ejs", { error: null, token });
  } catch (err) {
    console.error(err);
    res.render("reset-password.ejs", { error: "Something went wrong", token: null });
  }
};

// Handle Reset Password
exports.postResetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE reset_password_token=$1 AND reset_password_expires > NOW()",
      [token]
    );
    const user = result.rows[0];

    if (!user) {
      return res.render("reset-password.ejs", { error: "Invalid or expired token", token: null });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Update password and clear reset fields
    await db.query(
      "UPDATE users SET hash_password=$1, reset_password_token=NULL, reset_password_expires=NULL WHERE id=$2",
      [hashedPassword, user.id]
    );

    res.redirect("/login");
  } catch (err) {
    console.error(err);
    res.render("reset-password.ejs", { error: "Something went wrong", token });
  }
};

/* ---------------- SIGNUP / LOGIN ---------------- */

// Signup Page
exports.getAuthSignup = async (req, res) => {
  res.render('signup.ejs', { error: null });
};

// Login Page
exports.getAuthLogin = async (req, res) => {
  res.render('login.ejs', { error: null });
};

// Handle Signup
exports.authSignup = async (req, res) => {
  const { fullname, username, email, password } = req.body;

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE email = $1 OR username = $2",
      [email, username]
    );

    if (result.rows.length > 0) {
      return res.render("signup.ejs", { error: "User already exists with this email/username." });
    }

    // Hash password
    const hash = await bcrypt.hash(password, saltRounds);

    const insertResult = await db.query(
      "INSERT INTO users (fullname, username, email, hash_password) VALUES ($1, $2, $3, $4) RETURNING *",
      [fullname, username, email, hash]
    );

    const user = insertResult.rows[0];

    req.login(user, (err) => {
      if (err) return console.log(err);
      res.redirect("/dashboard");
    });

    req.session.user = user;
  } catch (err) {
    console.error("Signup error:", err);
    res.render("signup.ejs", { error: "Something went wrong." });
  }
};

// Handle Login
exports.AuthLogin = passport.authenticate("local", {
  successRedirect: "/dashboard",
  failureRedirect: "/login",
});

// Dashboard
exports.dashboard = async (req, res) => {
  const userId = req.user.id;
  const users = req.user;

  try {
    const result = await db.query("SELECT COUNT(*) FROM books WHERE uploaded_by = $1", [userId]);
    const bookCount = result.rows[0].count;

    res.render("dashboard.ejs", { user: users, bookCount });
  } catch (error) {
    console.error(error);
    res.render("dashboard.ejs", { error: "something went wrong" });
  }
};

// Logout
exports.logout = async (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.log(err);
      res.redirect("/dashboard");
    } else {
      res.redirect("/");
    }
  });
};
