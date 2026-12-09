"""
Prépare un jeu de données de développement via l'API du backend S&E.

Crée, s'ils n'existent pas :
  - un compte par rôle métier (direction, coordination, finances, suivi-évaluation,
    chef de projet, superviseur, agent de terrain) ;
  - trois régions (Niamey, Zinder, Tahoua) ;
  - deux bailleurs (UE, AFD) et deux partenaires (Croix-Rouge, ONG Karkara).

Aucun accès SQL : tout passe par l'API, avec les mêmes contrôles que l'application.
Les mots de passe générés sont ajoutés au fichier d'environnement passé en argument
(jamais affichés ni versionnés).

Usage :
    python3 tools/dev/seed-dev-data.py ../.env.backend.local [http://localhost:8080/api/v1]

Le fichier d'environnement doit contenir au minimum :
    export BOOTSTRAP_ADMIN_EMAIL="admin@binov.dev"
    export BOOTSTRAP_ADMIN_PASSWORD="..."
"""

import json
import re
import secrets
import sys
import urllib.error
import urllib.request

ENV_FILE = sys.argv[1] if len(sys.argv) > 1 else '.env.backend.local'
API = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080/api/v1'

ACCOUNTS = [
    ('DIR', 'dir@binov.dev', 'Aïcha', 'Moussa'),
    ('COORD', 'coord@binov.dev', 'Ibrahim', 'Sani'),
    ('FIN', 'fin@binov.dev', 'Hadiza', 'Issoufou'),
    ('SE', 'se@binov.dev', 'Mariama', 'Garba'),
    ('CP', 'cp@binov.dev', 'Oumarou', 'Hamani'),
    ('SUP', 'sup@binov.dev', 'Fati', 'Abdou'),
    ('AGENT', 'agent@binov.dev', 'Moussa', 'Idrissa'),
]

REGIONS = [('NIA', 'Niamey'), ('ZIN', 'Zinder'), ('TAH', 'Tahoua')]

DONORS = [('UE', 'Union européenne'), ('AFD', 'Agence française de développement')]

PARTNERS = [('CRN', 'Croix-Rouge nigérienne'), ('ONG-KARKARA', 'ONG Karkara')]


# Accès à l'API -----------------------------------------------------------------------


def call(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(API + path, method=method, data=data)
    request.add_header('Content-Type', 'application/json')

    if token:
        request.add_header('Authorization', f'Bearer {token}')

    try:
        with urllib.request.urlopen(request) as response:
            payload = response.read()
            return json.loads(payload)['data'] if payload else None
    except urllib.error.HTTPError as error:
        raise SystemExit(f'{method} {path} -> {error.code} {error.read().decode()[:300]}')


def items(payload):
    """Les listes paginées arrivent sous `content`, les autres directement."""
    return payload['content'] if isinstance(payload, dict) else payload


# Fichier d'environnement ------------------------------------------------------------------


def read_env():
    with open(ENV_FILE) as handle:
        return dict(re.findall(r'export (\w+)="([^"]*)"', handle.read()))


def remember(key, value):
    with open(ENV_FILE, 'a') as handle:
        handle.write(f'export {key}="{value}"\n')


# Comptes -------------------------------------------------------------------------------------


def new_password():
    return f'Binov-{secrets.token_hex(6)}-Dev!'


def login(email, password):
    return call('POST', '/auth/login', {'email': email, 'password': password})['accessToken']


def login_with_rotation(email, current, key):
    """Se connecte et remplace le mot de passe provisoire imposé à la première connexion."""
    token = login(email, current)

    if call('GET', '/auth/me', token=token)['mustChangePassword']:
        fresh = new_password()
        body = {'currentPassword': current, 'newPassword': fresh}
        call('POST', '/auth/change-password', body, token)
        remember(key, fresh)
        print(f'{email} : mot de passe personnel enregistré dans {key}')

    return token


def create_accounts(admin, organization_id):
    roles = items(call('GET', '/roles?size=50', token=admin))

    for code, email, first_name, last_name in ACCOUNTS:
        key = f'DEV_{code}_PASSWORD'
        if key in read_env():
            continue

        user = {
            'email': email,
            'firstName': first_name,
            'lastName': last_name,
            'organizationId': organization_id,
        }
        created = call('POST', '/users', user, admin)

        role = next(item for item in roles if item['code'] == code)
        assignment = {'roleId': role['id'], 'organizationId': organization_id}
        call('POST', f"/users/{created['id']}/roles", assignment, admin)

        remember(f'DEV_{code}_EMAIL', email)
        login_with_rotation(email, created['temporaryPassword'], key)


# Référentiels -------------------------------------------------------------------------------


def create_regions(admin):
    existing = {region['code'] for region in items(call('GET', '/referentials/regions?size=100', token=admin))}

    for code, name in REGIONS:
        if code not in existing:
            call('POST', '/referentials/regions', {'code': code, 'name': name}, admin)
            print(f'Région créée : {name}')


def create_named(path, entries, token):
    """Bailleurs et partenaires : créés par la coordination (droit project:update)."""
    existing = {item['code'] for item in items(call('GET', f'{path}?size=100', token=token))}

    for code, name in entries:
        if code not in existing:
            call('POST', path, {'code': code, 'name': name}, token)
            print(f'Créé ({path}) : {name}')


# Programme principal ---------------------------------------------------------------------------


def main():
    env = read_env()
    admin_password = env.get('DEV_ADMIN_PASSWORD', env['BOOTSTRAP_ADMIN_PASSWORD'])
    admin = login_with_rotation(env['BOOTSTRAP_ADMIN_EMAIL'], admin_password, 'DEV_ADMIN_PASSWORD')
    organization_id = call('GET', '/auth/me', token=admin)['roles'][0]['organizationId']

    create_accounts(admin, organization_id)
    create_regions(admin)

    env = read_env()
    coord = login(env['DEV_COORD_EMAIL'], env['DEV_COORD_PASSWORD'])
    create_named('/donors', DONORS, coord)
    create_named('/partners', PARTNERS, coord)

    print('Jeu de développement prêt.')


if __name__ == '__main__':
    main()
