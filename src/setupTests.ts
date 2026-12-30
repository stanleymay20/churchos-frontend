import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// jsdom in this Jest version lacks these; the router needs them.
Object.assign(global, { TextDecoder, TextEncoder });
