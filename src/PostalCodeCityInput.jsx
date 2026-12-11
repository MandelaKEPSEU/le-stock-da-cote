import { useEffect, useRef, useState } from 'react';

export default function PostalCodeCityInput({
  postal = '',
  city = '',
  prefix = '',
  required = true,
}) {
  const postalRef = useRef(null);
  const [code, setCode] = useState(postal || '');
  const [town, setTown] = useState(city || '');
  const [response, setResponse] = useState(null);
  useEffect(() => {
    if (!/^\d{5}$/.test(code)) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 8000);
    fetch(`https://geo.api.gouv.fr/communes?codePostal=${code}&fields=nom,code`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw Error('Service indisponible');
        return res.json();
      })
      .then((rows) => {
        if (!active || controller.signal.aborted) return;
        const names = [...new Set(rows.map((row) => row.nom))].sort((a, b) =>
          a.localeCompare(b, 'fr')
        );
        setResponse({ code, names });
        setTown((previous) =>
          names.length === 1 ? names[0] : names.includes(previous) ? previous : ''
        );
      })
      .catch(() => {
        if (active) setResponse({ code, names: [], failed: true });
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [code]);
  const current = response?.code === code ? response : null;
  const loading = /^\d{5}$/.test(code) && !current;
  const names = current?.names || [];
  useEffect(() => {
    postalRef.current?.setCustomValidity(
      loading
        ? 'Patientez pendant la recherche des communes.'
        : current && !current.failed && !names.length
          ? 'Code postal inconnu.'
          : ''
    );
  }, [loading, current, names.length]);
  return (
    <>
      <label>
        Code postal{required ? '' : ' (facultatif)'}
        <input
          ref={postalRef}
          name={`${prefix}postal_code`}
          value={code}
          required={required || !!town}
          pattern="[0-9]{5}"
          inputMode="numeric"
          maxLength={5}
          placeholder="Ex. : 77000"
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, '').slice(0, 5));
            setTown('');
          }}
        />
      </label>
      <label>
        Ville{required ? '' : ' (facultatif)'}
        {names.length > 1 ? (
          <select
            name={`${prefix}city`}
            required={required || !!code}
            value={town}
            onChange={(event) => setTown(event.target.value)}
          >
            <option value="">Sélectionnez une ville</option>
            {names.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        ) : (
          <input
            name={`${prefix}city`}
            value={town}
            required={required || !!code}
            readOnly={
              loading || names.length === 1 || (!!current && !current.failed && !names.length)
            }
            placeholder="Ex. : Melun"
            onChange={(event) => setTown(event.target.value)}
          />
        )}
        {loading && <small role="status">Recherche des communes…</small>}
        {current?.failed && <small>Service indisponible : saisissez la ville manuellement.</small>}
        {current && !current.failed && !names.length && (
          <small role="alert">Aucune commune trouvée pour ce code postal.</small>
        )}
      </label>
    </>
  );
}
