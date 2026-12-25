'use client';

import { Children, isValidElement, type ReactNode, useId, useState, useCallback } from 'react';
import * as Select from '@radix-ui/react-select';
import * as Checkbox from '@radix-ui/react-checkbox';
import * as Switch from '@radix-ui/react-switch';
import { Check, ChevronDown } from 'lucide-react';

type OptionProps = { value?: string | number; children?: ReactNode; disabled?: boolean };
function optionsFrom(children: ReactNode): OptionProps[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<OptionProps>(child)) return [];
    return [{ ...child.props, value: child.props.value ?? String(child.props.children ?? '') }];
  });
}

export function GlassSelect({ children, name, defaultValue, value, onValueChange, label, disabled }: {
  children: ReactNode; name?: string; defaultValue?: string; value?: string;
  onValueChange?: (value: string) => void; label: string; disabled?: boolean;
}) {
  const [selected, setSelected] = useState(defaultValue);
  const [container, setContainer] = useState<HTMLDialogElement | null>(null);

  const bindTrigger = useCallback((element: HTMLButtonElement | null) => {
    setContainer(element?.closest("dialog") ?? null);
  }, []);
  const options = optionsFrom(children);
  const current = value ?? selected ?? String(options[0]?.value ?? '');
  const empty = '__biblibox_empty__';
  return <Select.Root value={current || empty} disabled={disabled} onValueChange={next => {
    const decoded = next === empty ? '' : next;
    setSelected(decoded);
    onValueChange?.(decoded);
  }}>
    {name && <input type="hidden" name={name} value={current} />}
    <Select.Trigger ref={bindTrigger} className="glass-select" aria-label={label}>
      <Select.Value>{options.find(option => String(option.value) === current)?.children}</Select.Value><Select.Icon><ChevronDown size={16} /></Select.Icon>
    </Select.Trigger>
    <Select.Portal container={container}><Select.Content className="glass-options" position="popper" sideOffset={6}>
      <Select.Viewport>{options.map(option => <Select.Item className="glass-option"
        key={String(option.value)} value={String(option.value) || empty} disabled={option.disabled}>
        <Select.ItemText>{option.children}</Select.ItemText>
        <Select.ItemIndicator><Check size={16} /></Select.ItemIndicator>
      </Select.Item>)}</Select.Viewport>
    </Select.Content></Select.Portal>
  </Select.Root>;
}

export function GlassCheckbox({ name, defaultChecked, value = 'on', label, toggle = false }: {
  name: string; defaultChecked?: boolean; value?: string; label: string; toggle?: boolean;
}) {
  const id = useId();
  return <div className="glass-check-row">
    {toggle ? <Switch.Root id={id} name={name} value={value} defaultChecked={defaultChecked} className="glass-switch">
      <Switch.Thumb className="glass-switch-thumb" />
    </Switch.Root> : <Checkbox.Root id={id} name={name} value={value} defaultChecked={defaultChecked} className="glass-checkbox">
      <Checkbox.Indicator><Check size={16} /></Checkbox.Indicator>
    </Checkbox.Root>}
    <label htmlFor={id}>{label}</label>
  </div>;
}
