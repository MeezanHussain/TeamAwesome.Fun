const db = require("../../db/db");
const schema = process.env.NODE_ENV === "production" ? process.env.DB_SCHEMA : process.env.DEV_SCHEMA || "public";

// Add a new skill
const addSkill = async (req, res) => {
  try {
    const { skill } = req.body;
    if (!skill) {
      return res.status(400).json({ message: "Skill is required" });
    }

    const userId = req.user.id;
    const insertQuery = `
      INSERT INTO ${schema}.user_skills (user_id, skill)
      VALUES ($1, $2)
      RETURNING id, skill, created_at
    `;
    const result = await db.query(insertQuery, [userId, skill]);

    res.status(201).json({
      data: {
        skill: result.rows[0],
      },
    });
  } catch (error) {
    console.error("Error adding skill:", error);
    res.status(500).json({ message: "Failed to add skill" });
  }
};

// Delete an existing skill
const deleteSkill = async (req, res) => {
  try {
    const { skillId } = req.params;
    const userId = req.user.id;

    const deleteQuery = `
      DELETE FROM ${schema}.user_skills
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `;
    const result = await db.query(deleteQuery, [skillId, userId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Skill not found" });
    }

    res.status(200).json({ message: "Skill deleted successfully" });
  } catch (error) {
    console.error("Error deleting skill:", error);
    res.status(500).json({ message: "Failed to delete skill" });
  }
};

// Get all skills for a user
const getSkills = async (req, res) => {
  try {
    const { userName } = req.params;

    // Fetch the user ID based on the userName
    const userQuery = `
      SELECT id
      FROM ${schema}.users
      WHERE user_name = $1
    `;
    const userResult = await db.query(userQuery, [userName]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const userId = userResult.rows[0].id;

    const selectQuery = `
      SELECT id, skill, created_at
      FROM ${schema}.user_skills
      WHERE user_id = $1
      ORDER BY created_at DESC
    `;
    const result = await db.query(selectQuery, [userId]);

    res.status(200).json({
      data: {
        skills: result.rows,
      },
    });
  } catch (error) {
    console.error("Error fetching skills:", error);
    res.status(500).json({ message: "Failed to fetch skills" });
  }
};

module.exports = {
  addSkill,
  deleteSkill,
  getSkills,
};