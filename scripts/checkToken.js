require('dotenv').config();
const mongoose=require('mongoose');
const User=require('../src/models/User');
const Company=require('../src/models/Company');
const token='ed345f5c53e2ab69984e02d56f12bb45e1e10894cc49a05664a1e8a946a1b012';

(async ()=>{
  try{
    await mongoose.connect(process.env.MONGO_URI);
    const u=await User.findOne({resetPasswordToken:token});
    const c=await Company.findOne({resetPasswordToken:token});
    console.log('user:', u ? { id: u._id.toString(), email: u.email, expires: u.resetPasswordExpires } : null);
    console.log('company:', c ? { id: c._id.toString(), email: c.email, expires: c.resetPasswordExpires } : null);
    await mongoose.disconnect();
    process.exit(0);
  }catch(e){
    console.error(e);
    process.exit(1);
  }
})();
