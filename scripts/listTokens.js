require('dotenv').config();
const mongoose=require('mongoose');
const User=require('../src/models/User');
const Company=require('../src/models/Company');
(async ()=>{
  try{
    await mongoose.connect(process.env.MONGO_URI);
    const users=await User.find({resetPasswordToken:{ $exists:true, $ne:null }}).select('email resetPasswordToken resetPasswordExpires');
    const comps=await Company.find({resetPasswordToken:{ $exists:true, $ne:null }}).select('email resetPasswordToken resetPasswordExpires');
    console.log('users with token:', users.map(u=>({email:u.email, token:u.resetPasswordToken, expires:u.resetPasswordExpires}))); 
    console.log('companies with token:', comps.map(c=>({email:c.email, token:c.resetPasswordToken, expires:c.resetPasswordExpires}))); 
    await mongoose.disconnect();
    process.exit(0);
  }catch(e){
    console.error(e);
    process.exit(1);
  }
})();
