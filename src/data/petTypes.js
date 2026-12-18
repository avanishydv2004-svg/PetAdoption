// Shuru ke type (ye hamesha list me rahenge)
const petTypes = ["Dog", "Cat", "Rabbit", "Bird", "Hamster", "Fish"];

// Shuru ki product categories
export const productCategories = ["Food", "Toy", "Accessory", "Grooming", "Housing"];

// Shuru ki list + database me jitne bhi naye type/category hain (duplicate nahi, bade-chhote akshar ka farak nahi)
export const mergeOptions = (defaults, values) => {
  const extras = [];

  values.forEach((value) => {
    if (!value) {
      return;
    }

    const alreadyThere = [...defaults, ...extras].some(
      (option) => option.toLowerCase() === value.toLowerCase()
    );

    if (!alreadyThere) {
      extras.push(value);
    }
  });

  extras.sort((a, b) => a.localeCompare(b));

  return [...defaults, ...extras];
};

// Admin ka likha naya naam check karta hai. Sahi ho to khali text deta hai.
export const checkNewOption = (text) => {
  const name = text.trim();

  if (!name) {
    return "Enter the new name";
  }

  if (name.length < 2 || name.length > 20) {
    return "Name must be 2 to 20 characters";
  }

  if (!/^[A-Za-z][A-Za-z -]*$/.test(name)) {
    return "Use only letters, spaces or hyphen";
  }

  return "";
};

// "guinea   PIG" ko "Guinea Pig" banata hai
export const cleanOptionName = (text) =>
  text
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

// Naya naam pehle se list me ho (jaise "dog") to list wala naam wapas deta hai
export const findOption = (options, name) =>
  options.find((option) => option.toLowerCase() === name.toLowerCase());

export default petTypes;