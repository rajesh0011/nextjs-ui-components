import Image from "next/image";
import Todo from "./components/Todo";

export default function Home() {
  return (
    <>

    <h1 className="text-3xl font-bold underline">
      Hello world!
    </h1>
    <Todo />
    </>
  );
}
