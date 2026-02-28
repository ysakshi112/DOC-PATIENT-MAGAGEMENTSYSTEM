const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../models/user.js");
const Doctor = require("../models/doctor.js");
const Nurse = require("../models/nurse.js");
// const { OAuth2Client } = require("google-auth-library");
require("dotenv").config();

// const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const verifyUser = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.json("The Token is Not Available");
  } else {
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.json("The Token is Not Valid");
      } else {
        req.email = decoded.email;
        req.username = decoded.username;
        next();
      }
    });
  }
};

router.get("/", verifyUser, (req, res) => {
  return res.json({ email: req.email, username: req.username });
});

router.post("/register", async (req, res) => {
  const { userName, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res
        .status(400)
        .json({ error: "User with this email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      userName,
      email,
      password: hashedPassword,
    });

    const savedUser = await newUser.save();

    res.json({ savedUser, message: "Success" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    let user, doctor, nurse;
    let isPasswordValid = false;

    user = await User.findOne({ email });
    doctor = await Doctor.findOne({ email });
    nurse = await Nurse.findOne({ email });

    if (user || doctor || nurse) {
      if (user) {
        isPasswordValid = await bcrypt.compare(password, user.password);
      } else if (doctor) {
        isPasswordValid = await bcrypt.compare(password, doctor.password);
      } else if (nurse) {
        isPasswordValid = await bcrypt.compare(password, nurse.password);
      }

      if (isPasswordValid) {
        let token, role, loggedInUser;

        if (user) {
          token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "2d" }
          );
          role = user.role;
          loggedInUser = user;
        } else if (doctor) {
          token = jwt.sign(
            { id: doctor._id, role: doctor.role },
            process.env.JWT_SECRET,
            { expiresIn: "2d" }
          );
          role = doctor.role;
          loggedInUser = doctor;
        } else if (nurse) {
          token = jwt.sign(
            { id: nurse._id, role: nurse.role },
            process.env.JWT_SECRET,
            { expiresIn: "2d" }
          );
          role = nurse.role;
          loggedInUser = nurse;
        }

        res.cookie("token", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "None",
          maxAge: 2 * 24 * 60 * 60 * 1000, // 2 days
        });

        res.json({ status: "Success", token, role, user: loggedInUser });
      } else {
        res.status(401).json({ error: "Invalid email or password" });
      }
    } else {
      res.status(404).json({ error: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "User Logged Out" });
});

router.post("/google-login", async (req, res) => {
  const { tokenId } = req.body;

  try {
    const response = await client.verifyIdToken({
      idToken: tokenId,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const { email_verified, email } = response.payload;

    if (email_verified) {
      let user = await User.findOne({ email });

      if (!user) {
        user = new User({ email });
        await user.save();
      }

      const token = jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "2d" }
      );

      res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "None",
        maxAge: 2 * 24 * 60 * 60 * 1000,
      });

      return res.json({ status: "Success", token, user });
    } else {
      return res.status(401).json({ error: "Google email not verified" });
    }
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

module.exports = router;