// Import the filesystem module to interact with the file system
import * as fs from "fs";

// Define the path to the database file
const databasePath = "./database.json";

// Export the `initDB` function, which initializes the database
export function initDB() {
    // Read the existing database file and parse it into a JavaScript object
    // Custom reviver function transforms values with dataType 'Map' into JavaScript Map objects
    const db = JSON.parse(fs.readFileSync(databasePath, "utf8"), (_, value) => {
        if (typeof value === "object" && value !== null) {
            if (value.dataType === "Map") {
                return new Map(value.value);
            }
        }
        return value;
    });

    // Return an object containing methods for manipulating the database
    return {
        getState: (state) => {
            return db.states[state];
        },
        // Don't know if this is necessary or if it even works
        getStates: () => {
            return Array.from(db.states.values()).map(obj => ({ ...obj }));
        },
        getProvider: (provider) => {
            return db.providers[provider];
        },
        getPlan: (plan) => {
            return db.plans[plan];
        }
    };
}