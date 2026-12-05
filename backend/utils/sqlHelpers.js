export function buildSet(columnNames, changes) {
    const sets = [];
    const values = [];

    for (const [key, column] of Object.entries(columnNames)) {
        if (changes[key] !== undefined) {
            values.push(changes[key]);
            sets.push(`${column} = $${values.length}`);
        }
    }

    return { sets, values };
}