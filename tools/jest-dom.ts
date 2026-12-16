import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

// CI runners share few cores between projects: the 1 s default is too short for the first render.
configure({ asyncUtilTimeout: 5_000 });
