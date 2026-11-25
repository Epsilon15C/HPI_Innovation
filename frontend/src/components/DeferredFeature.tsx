import {
  Component,
  lazy,
  Suspense,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { DialogFrame } from './DialogFrame';

class FeatureBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
type Feedback<P> = (props: P, failed: boolean, retry: () => void) => ReactNode;
// Creating the wrapper does not import the feature. Keep the successful first load across openings.
export function deferredComponent<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
  feedback: Feedback<NoInfer<P>>,
) {
  let ready: ComponentType<P> | undefined;
  const request = () =>
    load().then((module) => {
      ready = module.default;
      return module;
    });
  const first = lazy(request);
  return function Deferred(props: P) {
    const [attempt, setAttempt] = useState(0),
      View = useMemo(() => ready || (attempt ? lazy(request) : first), [attempt]);
    const retry = () => setAttempt((value) => value + 1);
    return (
      <FeatureBoundary key={attempt} fallback={feedback(props, true, retry)}>
        <Suspense fallback={feedback(props, false, retry)}>
          <View {...props} />
        </Suspense>
      </FeatureBoundary>
    );
  };
}
export function DeferredNotice({
  name,
  failed,
  retry,
  onClose,
  closeLabel = 'Cerrar',
}: {
  name: string;
  failed: boolean;
  retry: () => void;
  onClose?: () => void;
  closeLabel?: string;
}) {
  const message = failed ? 'No se pudo abrir ' + name + '.' : 'Abriendo ' + name + '…';
  const content = (
    <div className={onClose ? 'modal-content' : 'deferred-feature'}>
      <p role={failed ? 'alert' : 'status'}>{message}</p>
      <div className="button-row">
        {failed && (
          <button type="button" className="outline" onClick={retry}>
            Reintentar
          </button>
        )}
        {onClose && (
          <button type="button" className="outline" onClick={onClose}>
            {closeLabel}
          </button>
        )}
      </div>
    </div>
  );
  return onClose ? (
    <DialogFrame label={message} onClose={onClose}>
      {content}
    </DialogFrame>
  ) : (
    content
  );
}
