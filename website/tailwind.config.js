/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#009AD7', // Habitat blue approx
                    dark: '#0077A8',
                },
                secondary: {
                    DEFAULT: '#003057', // Habitat navy approx
                },
                // New colors for disability awareness card
                cardBg: '#F9FAFB',
                cardHover: '#E5E7EB',
            },
            keyframes: {
                'fade-in-up': {
                    '0%': { opacity: '0', transform: 'translateY(24px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                kenburns: {
                    '0%': { transform: 'scale(1)' },
                    '100%': { transform: 'scale(1.08)' },
                },
            },
            animation: {
                'fade-in-up': 'fade-in-up 0.9s ease-out both',
                kenburns: 'kenburns 7s ease-out both',
            },
        },
        fontFamily: {
            sans: ['Pretendard', 'Inter', 'sans-serif'],
        },
    },
    plugins: [],
}
