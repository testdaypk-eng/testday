import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ChakraProvider, extendTheme } from '@chakra-ui/react'
import App from './App'
import './index.css'

// --- ADDED: Import React Quill's stylesheet ---
import 'react-quill/dist/quill.snow.css';
// --- END ADDITION ---

// --- DEFINE OUR PREMIUM THEME ---
const theme = extendTheme({
  fonts: {
    heading: `'Inter', sans-serif`,
    body: `'Inter', sans-serif`,
  },
  colors: {
    brand: {
      50: '#F0F9FF',
      100: '#E0F2FE',
      200: '#BAE6FD',
      300: '#7DD3FC',
      400: '#38BDF8',
      500: '#0EA5E9', 
      600: '#0284C7', 
      700: '#0369A1',
      800: '#075985',
      900: '#0C4A6E',
    },
  },
  components: {
    Button: {
      baseStyle: {
        _focus: {
          boxShadow: 'outline',
        },
      },
      variants: {
        solid: (props: any) => ({
          bg: props.colorScheme === 'brand' ? 'brand.600' : undefined,
          _hover: {
            bg: props.colorScheme === 'brand' ? 'brand.700' : undefined,
          },
        }),
      },
    },
    Th: {
      baseStyle: {
        fontWeight: '600',
        textTransform: 'uppercase',
        color: 'gray.500',
      },
    },
  },
  shadows: {
    'card-sm': '0 1px 3px 0 rgba(0, 0, 0, 0.03), 0 1px 2px -1px rgba(0, 0, 0, 0.03)',
    'card-md': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ChakraProvider theme={theme}>
        <App />
      </ChakraProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
