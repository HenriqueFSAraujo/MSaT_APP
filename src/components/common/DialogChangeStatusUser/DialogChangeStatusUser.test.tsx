import { AxiosHeaders, type AxiosResponse } from 'axios';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/services/api';
import { Endpoints } from '@/services/endpoints';
import { toast } from '@/utils/toast';
import { DialogChangeStatusUser } from './DialogChangeStatusUser';

vi.mock('@/utils/toast', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const response: AxiosResponse<string> = {
  data: 'Usuário atualizado.',
  status: 200,
  statusText: 'OK',
  headers: new AxiosHeaders(),
  config: { headers: new AxiosHeaders() },
};

const renderDialog = (status: boolean, userId: number) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const onOpenChange = vi.fn();

  render(
    <QueryClientProvider client={queryClient}>
      <DialogChangeStatusUser
        open
        onOpenChange={onOpenChange}
        status={status}
        userId={userId}
      />
    </QueryClientProvider>,
  );

  return { onOpenChange };
};

describe('DialogChangeStatusUser', () => {
  beforeEach(() => {
    localStorage.setItem('token', 'test-token');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it.each([
    { name: 'deactivates an active user', initialStatus: true, expectedStatus: false },
    { name: 'activates an inactive user', initialStatus: false, expectedStatus: true },
  ])(
    '$name',
    async ({ initialStatus, expectedStatus }) => {
      const put = vi.spyOn(api, 'put').mockResolvedValue(response);
      const { onOpenChange } = renderDialog(initialStatus, 42);

      fireEvent.click(screen.getByRole('button', { name: 'Alterar status' }));

      await waitFor(() => {
        expect(put).toHaveBeenCalledWith(
          `${Endpoints.Users.ChangeStatus}/42`,
          { isActive: expectedStatus },
          { headers: { Authorization: 'Bearer test-token' } },
        );
        expect(onOpenChange).toHaveBeenCalledWith(false);
      });
    },
  );

  it('keeps the dialog open and re-enables the action when the request fails', async () => {
    let rejectRequest: (error: Error) => void = () => undefined;
    const request = new Promise<AxiosResponse<string>>((_resolve, reject) => {
      rejectRequest = reject;
    });
    const put = vi.spyOn(api, 'put').mockReturnValue(request);
    const { onOpenChange } = renderDialog(true, 42);
    const button = screen.getByRole('button', { name: 'Alterar status' });

    fireEvent.click(button);

    await waitFor(() => expect(put).toHaveBeenCalled());
    await waitFor(() => expect(button.matches(':disabled')).toBe(true));

    rejectRequest(new Error('Network error'));
    await waitFor(() => expect(button.matches(':disabled')).toBe(false));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Erro ao alterar status do usuário.');
  });
});
