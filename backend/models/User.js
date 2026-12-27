const mongoose = require("mongoose")
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
   name: {
      type: String,
      required: true,
   },
   email: {
      type: String,
      unique: [true, "Account already exists with this email"],
      required: true,
      lowercase: true,
   },
   password: {
      type: String,
      required: true,
   },
   role:{
      type: String,
      enum: ["fan", "admin"],
      required: true,
       default: "fan"
   },
},{timestamps: true})

//Encrypt password defore save
userSchema.pre("save", async function () {
   if (!this.isModified("password")) return ;
   this.password = await bcrypt.hash(this.password, 10);
  
});

//Match entered password
userSchema.methods.matchPassword = function (enteredPassword){
   return bcrypt.compare(enteredPassword, this.password);
};


const User = mongoose.model("User", userSchema);

module.exports = User