import React from 'react';
import { render } from '@testing-library/react-native';
import Slider from '../Slider';

describe('Slider', () => {
  it('renders without crashing', () => {
    const { toJSON } = render(<Slider />);
    expect(toJSON()).not.toBeNull();
  });

  it('renders with custom value', () => {
    const { toJSON } = render(<Slider value={0.5} />);
    expect(toJSON()).toBeDefined();
  });

  it('accepts onValueChange callback', () => {
    const onValueChange = jest.fn();
    const { toJSON } = render(<Slider value={0.3} onValueChange={onValueChange} />);
    expect(toJSON()).toBeDefined();
  });
});
