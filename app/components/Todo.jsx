
"use client";

import { useState } from "react";

const Todo = () => {
  const [inputValue, setInputValue] = useState("");
  const [todo, setTodo] = useState([]);
  const [editIndex, setEditIndex] = useState(null);

  // Add or Update
  const handleSubmit = () => {
    if (inputValue.trim() === "") return;

    if (editIndex !== null) {
      const updatedTodo = [...todo];
      updatedTodo[editIndex] = inputValue;
      setTodo(updatedTodo);
      setEditIndex(null);
    } else {
      setTodo([...todo, inputValue]);
    }

    setInputValue("");
  };

  // Edit
  const handleEdit = (index) => {
    setInputValue(todo[index]);
    setEditIndex(index);
  };

  // Delete
  const handleDelete = (index) => {
    setTodo(todo.filter((_, i) => i !== index));

    if (editIndex === index) {
      setInputValue("");
      setEditIndex(null);
    } else if (editIndex !== null && editIndex > index) {
      setEditIndex(editIndex - 1);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center items-center p-4">

      <div className="bg-white p-6 rounded-lg shadow-md w-full max-w-md">

        <h1 className="text-2xl font-bold text-center mb-5">
          Todo App
        </h1>

        <div className="flex gap-2 mb-5">

          <input
            type="text"
            placeholder="Enter todo..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="border p-2 rounded w-full outline-none focus:border-blue-500"
          />

          <button
            onClick={handleSubmit}
            className="bg-blue-500 text-white px-4 rounded hover:bg-blue-600"
          >
            {editIndex !== null ? "Update" : "Add"}
          </button>

        </div>

        <ul className="space-y-3">

          {todo.map((item, index) => (
            <li
              key={index}
              className="flex justify-between items-center bg-gray-100 p-3 rounded"
            >
              <span>{item}</span>

              <div className="flex gap-2">

                <button
                  onClick={() => handleEdit(index)}
                  className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(index)}
                  className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                >
                  Delete
                </button>

              </div>
            </li>
          ))}

        </ul>

      </div>
    </div>
  );
};

export default Todo;
