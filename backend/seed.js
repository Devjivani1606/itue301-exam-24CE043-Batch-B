require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Mehta',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Patel',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopedics',
    consultationFee: 800,
    isAvailable: false, // Required by Task 4: at least one doctor unavailable
  },
];

async function seed() {
  try {
    await connectDB();

    // Seed doctors idempotently by name
    for (const docData of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: docData.name },
        { $set: docData },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`[SEED] Ensured ${SEED_DOCTORS.length} doctors exist (1 unavailable).`);

    // Seed a doctor login account directly in MongoDB (Task 3 hint)
    const doctorEmail = 'doctor@medislot.com';
    const existingDoctor = await User.findOne({ email: doctorEmail });
    if (!existingDoctor) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Ananya Sharma',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log(`[SEED] Created doctor account: ${doctorEmail} / Doctor@123`);
    } else {
      console.log(`[SEED] Doctor account already exists: ${doctorEmail}`);
    }

    // Seed a sample patient account for quick testing
    const patientEmail = 'patient@medislot.com';
    const existingPatient = await User.findOne({ email: patientEmail });
    if (!existingPatient) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Aarav Shah',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456789',
        role: 'patient',
      });
      console.log(`[SEED] Created patient account: ${patientEmail} / Patient@123`);
    } else {
      console.log(`[SEED] Patient account already exists: ${patientEmail}`);
    }

    const doctors = await Doctor.find().sort({ name: 1 });
    console.log('\nSeeded Doctors:');
    doctors.forEach((d) => {
      console.log(
        ` - ${d._id} | ${d.name} (${d.specialization}) | ₹${d.consultationFee} | isAvailable=${d.isAvailable}`
      );
    });
  } catch (err) {
    console.error('[SEED] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
