const { MongoClient } = require("mongodb");
require("dotenv").config({ path: "./config.env" });

async function main() {
  const Db = process.env.ATLAS_URI;
  const client = new MongoClient(Db);

  try {
    await client.connect();

    const db = client.db("oscpets_v2");

    // ✅ Insert test data (this creates a collection if none exists)
    await db.collection("testCollection").insertOne({ hello: "world" });

    // ✅ Now list collections
    const collections = await db.collections();
    collections.forEach((collection) =>
      console.log("📦 Collection:", collection.collectionName)
    );

  } catch (e) {
    console.error("❌ Error:", e);
  } finally {
    await client.close();
  }
}

main();
