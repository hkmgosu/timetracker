# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - generic [ref=e4]:
      - img "GUX Logo" [ref=e6]
      - generic [ref=e7]:
        - generic [ref=e8]: Iniciar Sesión
        - generic [ref=e9]: Ingresa tus credenciales para acceder al sistema
    - generic [ref=e10]:
      - button "Continuar con Google" [ref=e12] [cursor=pointer]:
        - img
        - text: Continuar con Google
      - generic [ref=e17]: o
      - generic [ref=e18]:
        - generic [ref=e19]:
          - generic [ref=e20]: Email
          - textbox "Email" [ref=e21]
        - generic [ref=e22]:
          - generic [ref=e23]: Contraseña
          - generic [ref=e24]:
            - textbox "Contraseña" [ref=e25]
            - button [ref=e26] [cursor=pointer]:
              - img
        - button "Iniciar Sesión" [ref=e27] [cursor=pointer]
      - link "¿Olvidaste tu contraseña?" [ref=e29] [cursor=pointer]:
        - /url: /forgot-password
  - region "Notifications (F8)":
    - list
  - button "Open Next.js Dev Tools" [ref=e35] [cursor=pointer]:
    - img [ref=e36] [cursor=pointer]
  - alert [ref=e39]: GUX TimeTracker
```