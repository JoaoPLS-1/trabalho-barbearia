import { useEffect, useId, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, ApiError } from '../../lib/api';
import { date, time } from '../../lib/format';
import type { Agendamento } from '../../lib/types';
import { useActiveCompany } from '../../app/company-context';
import { useUnsavedChanges } from '../../components/UnsavedChanges';
import { Dialog } from '../../components/Dialog';

type FinalStatus = 'CONCLUIDO' | 'CANCELADO' | 'FALTOU';
const labels = {
  CONCLUIDO: 'Concluir atendimento',
  CANCELADO: 'Cancelar agendamento',
  FALTOU: 'Marcar falta',
};
const cancellationClosed =
  'Não é possível cancelar após o horário final do agendamento. Marque como concluído ou falta.';

export function BookingActions({
  item,
  onLocked,
  onUpdated,
}: {
  item: Agendamento;
  onLocked: (locked: boolean) => void;
  onUpdated: (item: Agendamento) => void;
}) {
  const company = useActiveCompany(),
    cache = useQueryClient();
  const reasonId = useId();
  const [target, setTarget] = useState<FinalStatus | null>(null),
    [uncertain, setUncertain] = useState(false),
    [checked, setChecked] = useState(false),
    [message, setMessage] = useState(''),
    [showBlocked, setShowBlocked] = useState(false);
  const [now, setNow] = useState(Date.now());
  const cancellationExpired = now > Date.parse(item.fim);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  function updated(result: Agendamento) {
    onUpdated(result);
    void cache.invalidateQueries({ queryKey: ['empresa', company.id] });
  }
  const mutation = useMutation({
    mutationFn: (status: FinalStatus) =>
      api<Agendamento>('/agendamentos/' + item.id + '/status', {
        empresaId: company.id,
        method: 'PATCH',
        body: { status },
      }),
    onSuccess: (result) => {
      setUncertain(false);
      setTarget(null);
      setMessage('Situação atualizada.');
      updated(result);
    },
    onError: (error) => {
      setMessage(errorMessage(error));
      setUncertain(
        !(error instanceof ApiError) ||
          error.status === 0 ||
          error.status >= 500 ||
          error.code === 'OPERACAO_CONCORRENTE',
      );
      setChecked(false);
    },
  });
  const check = useMutation({
    mutationFn: () =>
      api<Agendamento>('/agendamentos/' + item.id, { empresaId: company.id }),
    onSuccess: (result) => {
      updated(result);
      setChecked(true);
      if (result.status !== 'AGENDADO') {
        setUncertain(false);
        setTarget(null);
        setMessage('A situação atual foi consultada.');
      } else if (
        target === 'CANCELADO' &&
        Date.now() > Date.parse(result.fim)
      ) {
        setUncertain(false);
        setTarget(null);
        setMessage(cancellationClosed);
      } else {
        setMessage(
          'O atendimento continua agendado. Você pode repetir a mesma ação.',
        );
      }
    },
    onError: (error) => setMessage(errorMessage(error)),
  });
  const locked = mutation.isPending || check.isPending || uncertain;
  useEffect(() => {
    onLocked(locked);
    return () => onLocked(false);
  }, [locked, onLocked]);
  const guard = useUnsavedChanges(false, locked, {
    busyTitle: 'Atualização pendente',
    busyMessage:
      'Consulte a situação do atendimento antes de sair dos detalhes.',
  });
  function closeConfirmation() {
    if (locked) return;
    setTarget(null);
    setMessage('');
  }
  function selectAction(status: FinalStatus) {
    const current = Date.now();
    setNow(current);
    if (status === 'CANCELADO' && current > Date.parse(item.fim)) {
      setShowBlocked(true);
      return;
    }
    setTarget(status);
    setMessage('');
    mutation.reset();
  }
  function confirmAction() {
    if (
      !target ||
      mutation.isPending ||
      check.isPending ||
      (uncertain && !checked)
    )
      return;
    const current = Date.now();
    setNow(current);
    if (target === 'CANCELADO' && current > Date.parse(item.fim)) {
      setMessage(cancellationClosed);
      return;
    }
    mutation.mutate(target);
  }
  const feedback = message && (
    <p role="status" className="form-note">
      {message}
    </p>
  );
  return (
    <div className="booking-actions">
      {!target && feedback}
      {item.status === 'AGENDADO' && !target && (
        <>
          <h4>Resolver atendimento</h4>
          <div className="form-actions">
            {(Object.keys(labels) as FinalStatus[]).map((status) => {
              const blockedCancellation =
                status === 'CANCELADO' && cancellationExpired;
              return (
                <button
                  key={status}
                  className="button secondary small"
                  disabled={
                    status !== 'CANCELADO' && Date.parse(item.inicio) > now
                  }
                  aria-disabled={blockedCancellation || undefined}
                  aria-describedby={blockedCancellation ? reasonId : undefined}
                  title={blockedCancellation ? cancellationClosed : undefined}
                  onClick={() => selectAction(status)}
                >
                  {labels[status]}
                </button>
              );
            })}
          </div>
          {cancellationExpired && (
            <p id={reasonId} className="details-note">
              {cancellationClosed}
            </p>
          )}
          {Date.parse(item.inicio) > now && (
            <p className="details-note">
              Concluir e marcar falta ficam disponíveis a partir do início
              previsto. Você pode cancelar até o horário final do agendamento.
            </p>
          )}
        </>
      )}
      {target && (
        <Dialog
          title={labels[target] + '?'}
          onClose={closeConfirmation}
          locked={locked}
        >
          <div className="form-body finalization-confirm">
            <p>
              <strong>{item.cliente.nome}</strong> · {company.nome}
            </p>
            <p>
              {date(item.inicio, company.fusoHorario)} ·{' '}
              {time(item.inicio, company.fusoHorario)} às{' '}
              {time(item.fim, company.fusoHorario)} · {item.profissional.nome}
            </p>
            <p>
              {target === 'CANCELADO'
                ? 'O horário será liberado e o registro continuará no histórico.'
                : target === 'FALTOU'
                  ? 'O atendimento será registrado como falta e sairá das pendências.'
                  : 'O atendimento será concluído e sairá das pendências.'}{' '}
              Esta decisão não pode ser desfeita pela recepção.
            </p>
            {target === 'CANCELADO' && cancellationExpired && (
              <p role="alert">{cancellationClosed}</p>
            )}
            {feedback}
            {uncertain && (
              <p role="alert">
                A resposta não foi confirmada. Consulte a situação antes de
                repetir a mesma ação.
              </p>
            )}
            <div className="form-actions">
              {!locked && (
                <button
                  className="button secondary small"
                  onClick={closeConfirmation}
                >
                  Voltar aos detalhes
                </button>
              )}
              {uncertain && (
                <button
                  className="button secondary small"
                  disabled={mutation.isPending || check.isPending}
                  onClick={() => check.mutate()}
                >
                  Consultar situação
                </button>
              )}
              <button
                className="button small"
                disabled={
                  mutation.isPending ||
                  check.isPending ||
                  (uncertain && !checked) ||
                  (target === 'CANCELADO' && cancellationExpired)
                }
                onClick={confirmAction}
              >
                {mutation.isPending
                  ? 'Atualizando…'
                  : uncertain
                    ? 'Repetir a mesma ação'
                    : 'Confirmar ação'}
              </button>
            </div>
            {mutation.isError && !uncertain && (
              <button className="text-button" onClick={() => check.mutate()}>
                Atualizar situação do atendimento
              </button>
            )}
          </div>
        </Dialog>
      )}
      {showBlocked && (
        <Dialog
          title="Cancelamento indisponível"
          onClose={() => setShowBlocked(false)}
        >
          <div className="form-body">
            <p role="alert">{cancellationClosed}</p>
            <div className="form-actions">
              <button className="button" onClick={() => setShowBlocked(false)}>
                Entendi
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {guard.confirmation}
    </div>
  );
}
