// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// React Router v7 requires TextEncoder/TextDecoder which older jsdom doesn't provide
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Silence console.error in tests — correctness is verified through assertions,
// not console output. This suppresses both React act() boundary warnings and
// expected service-layer error logs from error-path tests.
jest.spyOn(console, 'error').mockImplementation(() => {});
