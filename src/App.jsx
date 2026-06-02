import { Toaster } from "react-hot-toast";
import Routes from "./routes";
import { Fragment } from "react";

function App() {
  return (
    <Fragment>
      <Routes />
      <Toaster position="top-center" reverseOrder={false} />
    </Fragment>
  );
}

export default App;