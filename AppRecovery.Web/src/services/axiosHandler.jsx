import axios from "axios";

var jwtToken = "";
if (sessionStorage.getItem("ACCESS_TOKEN"))
  jwtToken = "Bearer " + sessionStorage.getItem("ACCESS_TOKEN");
//manejo de axios

export default axios.create({
  headers: {
    "Content-Type": "application/json",
    Authorization: jwtToken,
  },
});
