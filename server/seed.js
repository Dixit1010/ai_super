const mongoose = require('mongoose');
const KnowledgeBase = require('./models/KnowledgeBase');
require('dotenv').config();

// Sample knowledge base entries for a fake salon business
const seedData = [
  {
    question: "What are your salon hours?",
    answer: "We're open Monday through Friday from 9:00 AM to 7:00 PM, Saturday from 8:00 AM to 6:00 PM, and Sunday from 10:00 AM to 4:00 PM.",
    category: "hours",
    tags: ["hours", "schedule", "open", "time"],
    confidence: 0.95,
    source: "manual",
    usageCount: 15
  },
  {
    question: "How much does a haircut cost?",
    answer: "Our haircut prices start at $35 for women and $25 for men. Premium cuts and styling are available for $50-$75.",
    category: "pricing",
    tags: ["price", "cost", "haircut", "money"],
    confidence: 0.9,
    source: "manual",
    usageCount: 12
  },
  {
    question: "Do you offer hair coloring services?",
    answer: "Yes! We offer full hair coloring services including highlights, balayage, ombre, and full color treatments. Prices range from $80-$150 depending on the service.",
    category: "services",
    tags: ["color", "highlight", "balayage", "dye"],
    confidence: 0.9,
    source: "manual",
    usageCount: 8
  },
  {
    question: "How do I book an appointment?",
    answer: "You can book an appointment by calling us at (555) 123-4567, visiting our website, or using our mobile app. We recommend booking at least a week in advance.",
    category: "booking",
    tags: ["appointment", "book", "schedule", "reservation"],
    confidence: 0.95,
    source: "manual",
    usageCount: 20
  },
  {
    question: "What is your cancellation policy?",
    answer: "We require 24-hour notice for cancellations. Cancellations made less than 24 hours in advance may be subject to a 50% cancellation fee.",
    category: "policy",
    tags: ["cancel", "policy", "fee", "notice"],
    confidence: 0.85,
    source: "manual",
    usageCount: 5
  },
  {
    question: "Do you accept walk-ins?",
    answer: "Yes, we accept walk-ins based on availability. However, we highly recommend making an appointment to ensure you get the time slot you prefer.",
    category: "booking",
    tags: ["walk-in", "appointment", "availability"],
    confidence: 0.8,
    source: "manual",
    usageCount: 7
  },
  {
    question: "What hair products do you use?",
    answer: "We use professional-grade products from top brands including Redken, Matrix, and Olaplex. All products are salon-quality and designed for optimal hair health.",
    category: "services",
    tags: ["products", "brands", "professional", "quality"],
    confidence: 0.85,
    source: "manual",
    usageCount: 3
  },
  {
    question: "Do you offer bridal hair services?",
    answer: "Yes! We specialize in bridal hair styling including updos, half-up styles, and hair accessories. Bridal packages start at $150 and include a trial session.",
    category: "services",
    tags: ["bridal", "wedding", "updo", "special"],
    confidence: 0.9,
    source: "manual",
    usageCount: 4
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept cash, all major credit cards (Visa, MasterCard, American Express), and digital payments like Apple Pay and Google Pay.",
    category: "general",
    tags: ["payment", "cash", "credit", "card"],
    confidence: 0.95,
    source: "manual",
    usageCount: 6
  },
  {
    question: "Do you have parking available?",
    answer: "Yes, we have free parking available in our lot behind the salon. Street parking is also available on Main Street.",
    category: "general",
    tags: ["parking", "free", "location"],
    confidence: 0.8,
    source: "manual",
    usageCount: 2
  }
];

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-supervisor', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Clear existing data
    await KnowledgeBase.deleteMany({});
    console.log('Cleared existing knowledge base entries');

    // Insert seed data
    await KnowledgeBase.insertMany(seedData);
    console.log(`Inserted ${seedData.length} knowledge base entries`);

    // Display summary
    const totalEntries = await KnowledgeBase.countDocuments();
    const entriesByCategory = await KnowledgeBase.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('\n=== Seed Data Summary ===');
    console.log(`Total entries: ${totalEntries}`);
    console.log('\nEntries by category:');
    entriesByCategory.forEach(cat => {
      console.log(`  ${cat._id}: ${cat.count} entries`);
    });

    console.log('\nSeed data inserted successfully!');
    process.exit(0);

  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seed function
seedDatabase();
