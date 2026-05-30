import { createTheme } from "@mui/material/styles";

// const breakpoints = createBreakpoints({
//   values: {
//     xs: 0,
//     sm: 600,
//     md: 960,
//     lg: 1280,
//     xl: 1920,
//   },
// });

export const theme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 960,
      lg: 1280,
      xl: 1920,
    },
  },
  palette: {
    primary: {main: "#ed1c24"},// { main: "#ed1c24"},
    secondary: { main: "#212529" },
    default: { main: "#faf3e9"},
    background: { default: "#fff" },
    darkLigth:  { main: "#6c757d"  },
    grayLigth:  {  main: "#e2e3e5"  },
    success: { main: "#198754" },
    error: {  main: "#ed1c24" },
    info: { main: "#0dcaf0" },
    warning: { main: "#ffc107"  },

    black: { main: "#000000" },
    white: { main: "#ffffff" },
    light: { main: "#f5f6fb" },
    //grayscale
    gray: { main: "#6c757d" },
    dark: { main: "#525358" },
    darkGray: { main: "#1a1b20" },
    //beige and emphasis
    beige: { main: "#faf3e9" },
    darkBeige: { main: "#d8d4cb" },
    //hinge
    coral: { main: "#e58a8a" },
    //red and emphasis
    redUsfq: { main: "#ed1c24" },
    darkRedUsfq: { main: "#c0161d" },
    //highlighters
    green: { main: "#5cb85c" },
    blue: { main: "#3d70b2" },
    orange: { main: "#ff8c00" },
  },
  typography: {
    fontFamily: [
      "-apple-system",
      "'Libre Baskerville',serif",
      "'Quicksand',sans-serif",
      "'Spectral',serif",
    ].join(","),
    fontWeightExtraLight: 200,
    fontWeightLight: 300,
    fontWeightRegular: 400,
    fontWeightBold: "bold",
    fontWeightExtraBold: 800,
    h1: {
      fontFamily: "'Libre Baskerville',serif",
    },
    h2: {
      fontFamily: "'Libre Baskerville',serif",
    },
    h3: {
      fontFamily: "'Libre Baskerville',serif",
    },
    h4: {
      fontFamily: "'Libre Baskerville',serif",
    },
    h5: {
      fontFamily: "'Libre Baskerville',serif",
    },
    h6: {
      fontFamily: "'Libre Baskerville',serif",
    },
    subtitle1: {
      fontFamily: "'Libre Baskerville',serif",
    },
    subtitle2: {
      fontFamily: "'Libre Baskerville',serif",
    },
    body1: {
      fontFamily: "'Quicksand',sans-serif",
    },
    body2: {
      fontFamily: "'Quicksand',sans-serif",
    },
    p: {
      fontFamily: "'Quicksand',sans-serif",
    },
    div: {
      fontFamily: "'Quicksand',sans-serif",
    },
    button: {
      fontFamily: "'Quicksand',sans-serif",
    },
    span: {
      fontFamily: "'Quicksand',sans-serif",
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        size: "medium",
      },
      styleOverrides: {
        sizeSmall: {
          padding: "4px 10px",
          fontSize: "0.8125rem",
        },
        sizeMedium: {
          padding: "8px 20px",
          fontSize: "0.9375rem",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: "small",
      },
    },
    MuiFormControl: {
      defaultProps: {
        size: "small",
      },
    },
    MuiInputLabel: {
      defaultProps: {
        size: "small",
      },
    },
    MuiSelect: {
      defaultProps: {
        size: "small",
      },
    },
    MuiCheckbox: {
      defaultProps: {
        size: "small",
      },
    },
    MuiRadio: {
      defaultProps: {
        size: "small",
      },
    },
    MuiSwitch: {
      defaultProps: {
        size: "small",
      },
    },
    MuiIconButton: {
      defaultProps: {
        size: "small",
      },
    },
    MuiFab: {
      defaultProps: {
        size: "small",
      },
    },
    MuiToggleButton: {
      defaultProps: {
        size: "small",
      },
    },
    MuiTable: {
      defaultProps: {
        size: "small",
      },
    },
    MuiAutocomplete: {
      defaultProps: {
        size: "small",
      },
    },
    MuiInputBase: {
      defaultProps: {
        size: "small",
      },
    },
    MuiOutlinedInput: {
      defaultProps: {
        size: "small",
      },
    },
    MuiFilledInput: {
      defaultProps: {
        size: "small",
      },
    },
    MuiInput: {
      defaultProps: {
        size: "small",
      },
    },
  },
});
