
import express from "express"; // Imports Express to create our web server.
import "dotenv/config"; // Loads environment variables from the .env file.
import mongoose from "mongoose"; // Imports Mongoose to communicate with MongoDB.
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Instantiate Express.
const app = express();

// Configure EJS as our view engine.
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Serve static files such as CSS from the public directory.
app.use(express.static("public"));

// Allow Express to read data submitted through HTML forms.
app.use(express.urlencoded({ extended: true }));
// Connect to MongoDB before handling requests.
let dbConnection = null;

app.use(async (req, res, next) => {
    try {
        if (!dbConnection) {
            dbConnection = mongoose.connect(process.env.MONGO_URI);
        }

        await dbConnection;
        next();

    } catch (err) {
        console.error("Database connection error:", err);
        dbConnection = null;
        res.status(500).send("Database connection failed");
    }
});


// Define the structure of a Todo document.
const todoSchema = new mongoose.Schema({

    // Every todo must have a title.
    title: {
        type: String, // The title must be text.
        required: true, // A title cannot be left empty.
        trim: true, // Removes unnecessary spaces from the beginning and end.
    },

    // Description is optional.
    description: {
        type: String, // The description must be text.
        default: "", // Uses an empty string if no description is provided.
        trim: true, // Removes unnecessary spaces.
    },

    // Store the date when the todo is created.
    date: {
        type: Date, // The date must be a date value.
        default: Date.now, // Automatically records the current date.
    },

});

// Create the Todo model using our schema.
const Todo = mongoose.model("Todo", todoSchema);


// 1. READ ALL TODOS AND SEARCH TODOS.

// Handle GET requests to the homepage.
app.get("/", async (req, res) => {

    try {

        // Get the search text entered by the user.
        const search = (req.query.search || "").trim();

        // Initially, an empty filter means we want all todos.
        let filter = {};

        // Check whether the user has entered a search term.
        if (search !== "") {

            // Search in both title and description.
            filter = {
                $or: [

                    // Check whether the title contains the search text.
                    {
                        title: {
                            $regex: search,
                            $options: "i",
                        },
                    },

                    // Check whether the description contains the search text.
                    {
                        description: {
                            $regex: search,
                            $options: "i",
                        },
                    },

                ],
            };

        }

        // Retrieve todos matching our filter from MongoDB.
        const todos = await Todo.find(filter);

        // Display home.ejs and send the todos and search text to it.
        res.render("home", { todos, search });

    } catch (err) {

        // Display the error in the terminal if something goes wrong.
        console.error(err);

        // Send an error response to the browser.
        res.status(500).send("Error loading todos");

    }

});


// 2. CREATE A NEW TODO.

// Handle POST requests sent to /todo.
app.post("/todo", async (req, res) => {

    try {

        // Create a new todo using the values submitted through the form.
        await Todo.create({

            // Get the title from the form and remove extra spaces.
            title: req.body.title?.trim(),

            // Get the description from the form and remove extra spaces.
            description: req.body.description?.trim(),

        });

        // Return the user to the homepage after creating the todo.
        res.redirect("/");

    } catch (err) {

        // Display the error in the terminal.
        console.error(err);

        // Send an error response if the todo could not be created.
        res.status(500).send("Error creating todo");

    }

});


// 3. UPDATE AN EXISTING TODO.

// Handle POST requests to /todo/:id.
app.post("/todo/:id", async (req, res) => {

    try {

        // Find the todo using its ID and update its title and description.
        await Todo.findByIdAndUpdate(req.params.id, {

            // Get the updated title from the edit form.
            title: req.body.title?.trim(),

            // Get the updated description from the edit form.
            description: req.body.description?.trim(),

        }, {

            // Make Mongoose check the schema validation rules.
            runValidators: true,

        });

        // Return to the homepage after updating.
        res.redirect("/");

    } catch (err) {

        // Display the error in the terminal.
        console.error(err);

        // Send an error response if updating fails.
        res.status(500).send("Error updating todo");

    }

});


// 4. DELETE AN EXISTING TODO.

// Handle DELETE requests to /todo/:id.
app.delete("/todo/:id", async (req, res) => {

    try {

        // Find the todo using its ID and delete it from MongoDB.
        await Todo.findByIdAndDelete(req.params.id);

        // Send a successful response to the browser.
        res.status(200).json({ success: true });

    } catch (err) {

        // Display the error in the terminal.
        console.error(err);

        // Send an unsuccessful response.
        res.status(500).json({ success: false });

    }

});


// CONNECT TO MONGODB.

// Start the server locally only.
if (!process.env.VERCEL) {
    app.listen(4000, () => {
        console.log("Server is running at http://localhost:4000");
    });
}

// Export the Express application for Vercel.
export default app;