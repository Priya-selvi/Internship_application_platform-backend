// Company controller
const Company = require('../models/Company');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

// Create or update company profile
exports.saveCompanyProfile = asyncHandler(async (req, res) => {
  // Extract values from the request body, handling both direct values and objects with autocomplete
  const processField = (field) => {
    const value = req.body[field];
    return value?.value !== undefined ? value.value : value;
  };

  const fields = {
    companyName: processField('companyName'),
    companyWebsite: processField('companyWebsite'),
    address: processField('address'),
    city: processField('city'),
    state: processField('state'),
    pincode: processField('pincode'),
    phone: processField('phone'),
    altPhone: processField('altPhone'),
    description: processField('description'),
    establishedYear: processField('establishedYear'),
    industry: processField('industry')
  };

  let company = await Company.findOne({ user: req.user.id });
  if (!company) {
    company = await Company.create({
      user: req.user.id,
      ...fields
    });
  } else {
    Object.assign(company, fields);
  }

  // Check if all required fields are filled
  const requiredFields = [
    'companyName',
    'companyWebsite',
    'address',
    'city',
    'state',
    'pincode',
    'phone',
    'description',
    'industry'
  ];
  
  company.profileCompleted = requiredFields.every(field => company[field]);
  await company.save();
  
  res.status(200).json({ profileCompleted: company.profileCompleted, company });
});

// Get company profile
exports.getCompanyProfile = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ user: req.user.id });
  if (!company) throw new ApiError(404, 'Company profile not found');
  res.json(company);
});
