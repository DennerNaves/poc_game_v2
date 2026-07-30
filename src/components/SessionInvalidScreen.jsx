import { useI18n } from "../i18n/I18nProvider.jsx";

function getMessages(t) {
  return {
    invalid: {
      title: t.invalidSessionTitle,
      body: t.invalidSessionBody,
    },
    expired: {
      title: t.invalidSessionTitle,
      body: t.expiredSessionBody,
    },
    network: {
      title: t.networkErrorTitle,
      body: t.networkErrorBody,
    },
  };
}

function SessionStatusScreen({ title, body }) {
  return (
    <main className="session-screen">
      <div className="session-screen__card">
        <h1>{title}</h1>
        <p>{body}</p>
      </div>
    </main>
  );
}

export function SessionInvalidScreen({ reason }) {
  const { t } = useI18n();
  const messages = getMessages(t);
  const message = messages[reason];
  return <SessionStatusScreen title={message.title} body={message.body} />;
}

export function SessionLoadingScreen() {
  const { t } = useI18n();
  return (
    <SessionStatusScreen
      title={t.sessionCheckTitle}
      body={t.sessionCheckBody}
    />
  );
}
